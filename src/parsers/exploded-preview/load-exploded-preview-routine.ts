import { createPredefinedDataTypes } from '../../data-types/predefined';
import { createInstructionRegistry, getRLLResolutionContext, type InstructionContext } from '../../types/instruction-registry';
import type { NormalizedDataType, NormalizedRoutine, PlcDocument, PlcSourceElement } from '../../types/normalized';
import { resolveRLLInstruction, type RLLAOIDefinition, type RLLAOIParameter, type RLLResolutionContext } from '../../rll';
import { bindRoutineInstructions } from '../aoi-registration';
import { normalizeRoutine } from '../l5x/l5x-to-normalized';
import { ensureArray, type L5XDataType, type L5XRoutine } from '../l5x/l5x-types';
import { indexPreviewEntries, type PreviewDiagnostic, type PreviewSourceEntry } from './inventory';
import type { ExplodedPreviewDeclaration, ExplodedPreviewIndex, ExplodedPreviewOwner, ExplodedPreviewRoutineEntry, VerifiedExplodedPreviewSource } from './index-exploded-preview';
import { createPreviewOperation, DEFAULT_PREVIEW_RESOURCE_LIMITS, PreviewOperationError, type PreviewOperation, type PreviewOperationOptions } from './operation';
import { readRootAttributes } from './v2/shared/read-root-attributes';
import { readXmlFile, type XmlAssemblyState } from './v2/shared/read-xml-collection';
import { restoreRllNumbers } from './v2/shared/routines/read-routines';
import { restoreStructuredTextBody } from './v2/shared/routines/structured-text';
import { createModuleTypeReader } from './module-type-reader';
import { selectedFBDContext } from './selected-fbd-context';
import { selectedRoutineComparisonDocument } from './selected-routine-comparison';
import { calledPreviewAOIs, completeAOIParameters } from './selected-owner-scope';

export interface ExplodedPreviewRoutineReference {
  /** Exact operand or Structured Text reference. */
  readonly operand: string;
  /** The selected root declaration, when it resolves uniquely in scope. */
  readonly declaration?: ExplodedPreviewDeclaration;
  /** Type at the end of the resolved member path. */
  readonly dataType?: string;
}

export interface LoadExplodedPreviewRoutineOptions extends PreviewOperationOptions {
  /** Retain direct selected body evidence for a bounded comparison detail job. */
  readonly comparisonSource?: boolean;
}

export interface ExplodedPreviewRoutineResult {
  readonly routine?: NormalizedRoutine;
  readonly instructionContext?: InstructionContext;
  readonly sourcePath?: string;
  readonly structuredTextPath?: string;
  readonly structuredTextSources?: ExplodedPreviewRoutineEntry['structuredTextSources'];
  /** Original decoded text when there is one sidecar, including any BOM and unchanged line endings. */
  readonly structuredText?: string;
  readonly diagnostics: readonly PreviewDiagnostic[];
  readonly references: readonly ExplodedPreviewRoutineReference[];
  /** Physical attributes from the selected captured routine file only. */
  readonly sourceElements?: readonly PlcSourceElement[];
  readonly sourceElementPath?: string;
  /** A selected routine never supplies an index of the complete preview. */
  readonly sourceIndexComplete?: false;
  /** Exact selected routine bodies for direct-source comparison, without a controller model. */
  readonly comparisonDocument?: PlcDocument;
}

const referencePath = /^(?:Program:([A-Za-z_][A-Za-z_0-9]*)\.)?([A-Za-z_][A-Za-z_0-9]*(?::[A-Za-z_0-9]+)*)((?:\.(?:[A-Za-z_][A-Za-z_0-9]*|[0-9]+))*)$/i;
const nameKey = (name: string) => name.toUpperCase();
const literalWord = /^(?:true|false|null|nan|infinity)$/i;
const bitContainer = /^(?:U?SINT|U?INT|U?DINT|U?LINT)$/i;
const systemBooleanOperand = /^S:(?:FS|Z|V|N|C)$/i;
const subscript = /\[([^[\]]*)\]/g;

const stReserved = new Set('IF THEN ELSE ELSIF END_IF CASE OF END_CASE FOR TO BY DO END_FOR WHILE END_WHILE REPEAT UNTIL END_REPEAT EXIT RETURN VAR VAR_INPUT VAR_OUTPUT VAR_IN_OUT VAR_TEMP VAR_GLOBAL END_VAR CONSTANT RETAIN AT PROGRAM END_PROGRAM FUNCTION END_FUNCTION FUNCTION_BLOCK END_FUNCTION_BLOCK TYPE END_TYPE STRUCT END_STRUCT ARRAY AND OR XOR NOT MOD BOOL BYTE WORD DWORD LWORD SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL TIME DATE TIME_OF_DAY TOD DATE_AND_TIME DT STRING WSTRING CHAR WCHAR'.split(' '));
const stToken = /\/\*[\s\S]*?(?:\*\/|$)|\/\/[^\r\n]*|\(\*[\s\S]*?(?:\*\)|$)|'(?:(?:\$|\\)[\s\S]|[^'])*?(?:'|$)|"(?:(?:\$|\\)[\s\S]|[^"])*?(?:"|$)|(?:\b[A-Za-z_][A-Za-z_0-9]*|\d+)#[A-Za-z_0-9.:-]+|(?:\d+(?:\.\d*)?|\.\d+)(?:[Ee][+-]?\d+)?|(?:Program:[A-Za-z_][A-Za-z_0-9]*\.)?[A-Za-z_][A-Za-z_0-9]*(?::[A-Za-z_0-9]+)*(?:\[[^[\]]*\])*(?:\.(?:[A-Za-z_][A-Za-z_0-9]*|\d+)(?:\[[^[\]]*\])*)*|[(),]|\[|\]/gi;

type OperandReferenceRule = 'name' | 'immediate' | readonly string[];
const lockDirectionOptions = ['NONE', 'IMMEDIATE FORWARD ONLY', 'IMMEDIATEFORWARDONLY', 'IMMEDIATE REVERSE ONLY', 'IMMEDIATEREVERSEONLY', 'POSITION FORWARD ONLY', 'POSITIONFORWARD', 'POSITION REVERSE ONLY', 'POSITIONREVERSE'];

// Source-backed fallback for instructions outside the reviewed runtime subset.
// Positions follow catalog/allen-bradley/v34/catalog.json operand tables and ST
// signatures. ACL's Yes/No spellings also occur in the native ModbusSlave export.
const instructionOperandRules: Readonly<Record<string, Readonly<Record<number, OperandReferenceRule>>>> = {
  GSV: { 0: 'name', 1: 'name', 2: 'name' },
  SSV: { 0: 'name', 1: 'name', 2: 'name' },
  JSR: { 0: 'name' }, JMP: { 0: 'name' }, LBL: { 0: 'name' }, JXR: { 0: 'name' },
  FOR: { 0: 'name' }, EVENT: { 0: 'name' },
  FAL: { 1: 'immediate', 2: 'immediate', 3: 'immediate' },
  FSC: { 1: 'immediate', 2: 'immediate', 3: 'immediate' },
  SWPB: { 1: 'immediate' },
  ACL: { 1: ['YES', 'NO'], 2: ['YES', 'NO'] },
  MAG: { 7: 'immediate', 8: 'immediate', 9: 'immediate', 11: 'immediate' },
  MAM: { 5: 'immediate', 7: 'immediate', 9: 'immediate', 10: 'immediate', 13: 'immediate', 14: 'immediate', 15: 'immediate', 17: 'immediate' },
  MAJ: { 4: 'immediate', 6: 'immediate', 8: 'immediate', 9: 'immediate', 12: 'immediate', 13: 'immediate', 14: 'immediate', 16: ['NONE'] },
  MAS: { 2: 'immediate', 3: 'immediate', 5: 'immediate', 6: 'immediate', 8: 'immediate' },
  MCLM: { 5: 'immediate', 7: 'immediate', 9: 'immediate', 10: 'immediate', 13: 'immediate', 15: 'immediate', 16: 'immediate', 19: 'immediate' },
  MCCM: { 8: 'immediate', 10: 'immediate', 12: 'immediate', 13: 'immediate',
    16: ['UNITS PER SEC3', 'UNITSPERSEC3', '% OF MAXIMUM', '%OFMAXIMUM', 'OFMAXIMUM', '% OF TIME', '%OFTIME', 'OFTIME', 'UNITS PER MASTERUNIT3', 'UNITSPERMASTERUNIT3', '% OF TIME-MASTER DRIVEN'],
    18: 'immediate', 19: 'immediate', 22: lockDirectionOptions },
  MCS: { 2: 'immediate', 3: 'immediate', 5: 'immediate', 6: 'immediate', 8: 'immediate' },
  MRP: { 2: 'immediate', 3: 'immediate' },
  MAR: { 2: 'immediate', 3: 'immediate', 6: 'immediate' },
  PCMD: { 0: 'name', 1: 'immediate' },
  MDCC: { 3: ['ACTUAL', 'COMMAND'] },
  MCPM: { 6: lockDirectionOptions },
  MCTPO: { 5: ['FORWARD', 'INVERSE'] },
};

interface ExpressionFrame {
  closer?: ')' | ']';
  mnemonic?: string;
  argumentStart: number;
  operands: string[];
  references: Set<string>[];
}

// One line or rung can contain millions of tokens. Bound comparison work
// independently of the XML nodes left after loading the opposite revision.
const maxExpressionSlots = DEFAULT_PREVIEW_RESOURCE_LIMITS.maxXmlNodes;
const maxExpressionTokens = 10 * maxExpressionSlots;
function tooComplex(path: string): never {
  throw new PreviewOperationError({ code: 'PREVIEW_EXPRESSION_LIMIT_EXCEEDED', location: { path },
    message: 'Routine expressions exceed the supported work limit. Use Raw to inspect the original file.' });
}

function checkRungWork(routine: L5XRoutine, operation: PreviewOperation, path: string) {
  // The rung parser retains tokens and their spans. Count a conservative upper
  // bound before it allocates them, across every body including online edits.
  let slots = 0;
  for (const body of ensureArray(routine.RLLContent)) for (const rung of ensureArray(body.Rung)) {
    const text = typeof rung.Text === 'string' ? rung.Text : rung.Text?.['#cdata'] || rung.Text?.['#text'];
    if (!text) continue;
    const units = /[A-Za-z_][A-Za-z_0-9]*|\d+|\S/g;
    while (units.test(text)) {
      if (++slots > maxExpressionSlots) tooComplex(path);
      if ((slots & 1023) === 0) operation.check(path);
    }
  }
}

/** Collect tag references with the same instruction operand rules in ladder and ST. */
function routineOperands(index: ExplodedPreviewIndex, owner: ExplodedPreviewOwner, routine: NormalizedRoutine,
  operation: PreviewOperation, comparisonPath?: string): string[] {
  let tokens = 0, slots = 0;
  const names = new Set<string>();
  const context: RLLResolutionContext = { softwareRevision: index.softwareRevision, processorType: index.processorType };
  const aoiNames = new Set(index.aois.filter(aoi => aoi.nameAvailable !== false).map(aoi => nameKey(aoi.name)));
  const visibleNames = new Set(index.declarations.filter(declaration => declaration.kind !== 'dataType'
    && (declaration.scope === 'controller' || declaration.ownerPath === owner.sourcePath)).map(declaration => nameKey(declaration.name)));
  const isComment = (token: string) => token.startsWith('/*') || token.startsWith('//') || token.startsWith('(*');

  const referenceOperands = (mnemonic: string, operands: readonly string[]): boolean[] => {
    mnemonic = nameKey(mnemonic);
    if (aoiNames.has(mnemonic)) return operands.map(() => true);
    const binding = resolveRLLInstruction({ mnemonic, operands }, context);
    const fields = binding.definition?.signatures.flatMap(signature => signature.operands) ?? [];
    return operands.map((operand, position) => {
      const bound = binding.operands[position];
      const matches = bound?.operandId ? fields.filter(field => field.id === bound.operandId) : [];
      if (matches.length && matches.every(field => /^(?:name|label name|list item|immediate)$/i.test(field.format?.trim() ?? '')
        || !!field.types?.length && field.types.every(type => /^(?:ROUTINE|TASK)$/i.test(type)))) return false;
      const rule = instructionOperandRules[mnemonic]?.[position];
      if (rule === undefined) return true;
      if (typeof rule === 'string') return false;
      const value = nameKey(operand.trim().replace(/\s+/g, ' '));
      // Enum aliases may also be visible tags in fields documented as tag-capable.
      return !rule.includes(value) || visibleNames.has(value);
    });
  };

  const addReference = (operand: string, destination: Set<string>) => {
    if (!referencePath.test(operand.replace(subscript, '')) || literalWord.test(operand) || destination.has(operand)) return;
    if (comparisonPath && ++slots > maxExpressionSlots) tooComplex(comparisonPath);
    destination.add(operand);
    for (const [, indexExpression] of operand.matchAll(subscript)) collectExpressionReferences(indexExpression, destination);
  };

  function collectExpressionReferences(source: string, destination: Set<string>): void {
    const frames: ExpressionFrame[] = [{ argumentStart: 0, operands: [], references: [destination] }];
    let pendingName: string | undefined;
    const finish = (frame: ExpressionFrame) => {
      const included = frame.mnemonic ? referenceOperands(frame.mnemonic, frame.operands) : undefined;
      const parent = frames[frames.length - 1].references;
      const target = parent[parent.length - 1];
      frame.references.forEach((references, position) => {
        if (included && !included[position]) return;
        for (const reference of references) target.add(reference);
      });
    };
    for (const match of source.matchAll(stToken)) {
      if (++tokens > maxExpressionTokens && comparisonPath) tooComplex(comparisonPath);
      if ((tokens & 1023) === 0) operation.check(comparisonPath);
      const token = match[0], start = match.index!;
      if (isComment(token)) continue;
      const frame = frames[frames.length - 1];
      // The next significant token distinguishes a call from a reference.
      const mnemonic = token === '(' ? pendingName : undefined;
      if (pendingName && !mnemonic) addReference(pendingName, frame.references[frame.references.length - 1]);
      pendingName = undefined;
      if (token === '(' || token === '[') {
        if (comparisonPath && frames.length > DEFAULT_PREVIEW_RESOURCE_LIMITS.maxXmlDepth) tooComplex(comparisonPath);
        frames.push({ closer: token === '(' ? ')' : ']', mnemonic, argumentStart: start + 1, operands: [], references: [new Set()] });
      } else if (token === frame.closer && frames.length > 1) {
        frame.operands.push(source.slice(frame.argumentStart, start));
        frames.pop();
        finish(frame);
      } else if (token === ',' && frame.mnemonic) {
        if (comparisonPath && ++slots > maxExpressionSlots) tooComplex(comparisonPath);
        frame.operands.push(source.slice(frame.argumentStart, start));
        frame.argumentStart = start + 1;
        frame.references.push(new Set());
      } else if (/^[A-Za-z_]/.test(token) && !stReserved.has(nameKey(token)) && referencePath.test(token.replace(subscript, ''))) {
        pendingName = token;
      }
    }
    const last = frames[frames.length - 1];
    if (pendingName) addReference(pendingName, last.references[last.references.length - 1]);
    // Preserve references from incomplete source expressions for the Raw fallback.
    while (frames.length > 1) {
      const frame = frames.pop()!;
      frame.mnemonic = undefined;
      finish(frame);
    }
  }

  if (routine.type === 'RLL') {
    for (const rung of routine.rungs) for (const instruction of rung.instructions) {
      const included = referenceOperands(instruction.mnemonic, instruction.operands);
      instruction.operands.forEach((operand, position) => {
        if (included[position]) collectExpressionReferences(operand, names);
      });
    }
  } else if (routine.type === 'FBD') {
    for (const sheet of routine.fbd?.sheets ?? []) for (const element of sheet.elements) {
      if ('operand' in element && element.operand) collectExpressionReferences(element.operand, names);
      if ('bindings' in element) for (const binding of element.bindings ?? []) {
        if (binding.argument) collectExpressionReferences(binding.argument, names);
      }
      if (element.kind === 'block') for (const array of element.arrays) {
        if (array.operand) collectExpressionReferences(array.operand, names);
      }
      if (element.kind === 'routine-control') for (const parameter of [...element.inputParameters, ...element.returnParameters]) {
        collectExpressionReferences(parameter, names);
      }
    }
  } else collectExpressionReferences((routine.stContent ?? []).map(line => line.text).join('\n'), names);
  return [...names];
}

function declaredAOIs(index: ExplodedPreviewIndex, routine: NormalizedRoutine, diagnostics: PreviewDiagnostic[]): RLLAOIDefinition[] {
  const mnemonics = new Set(routine.rungs.flatMap(rung => rung.instructions.map(instruction => nameKey(instruction.mnemonic))));
  for (const sheet of routine.fbd?.sheets ?? []) for (const element of sheet.elements) {
    if (element.kind === 'add-on-instruction' && element.name) mnemonics.add(nameKey(element.name));
  }
  return calledPreviewAOIs(index, mnemonics, diagnostics, 'RLL').flatMap(aoi => {
    const parameters = completeAOIParameters(index, aoi);
    if (!parameters) {
      diagnostics.push({ code: 'UNAVAILABLE_PREVIEW_AOI_CONTEXT', path: aoi.sourcePath,
        message: `The ${aoi.name} parameter metadata is incomplete. Its instruction context remains unavailable.` });
      return [];
    }
    return [{ name: aoi.name, parameters: parameters.map(parameter => {
      const usage = parameter.attributes.Usage;
      const optionalBool = (value?: string) => value === undefined ? undefined : /^(?:true|1)$/i.test(value);
      return { name: parameter.name, dataType: parameter.dataType, usage: usage === 'Output' || usage === 'InOut' ? usage : 'Input',
        required: optionalBool(parameter.attributes.Required), visible: optionalBool(parameter.attributes.Visible) } satisfies RLLAOIParameter;
    }) }];
  });
}

async function resolveReferences(
  index: ExplodedPreviewIndex, owner: ExplodedPreviewOwner, operands: readonly string[],
  readDataType: (declaration: ExplodedPreviewDeclaration) => Promise<L5XDataType | undefined>,
  readModuleTypes: (declarations: readonly ExplodedPreviewDeclaration[]) => Promise<readonly NormalizedDataType[]>,
  references: ExplodedPreviewRoutineReference[],
): Promise<void> {
  const declarations = new Map<string, ExplodedPreviewDeclaration[]>();
  const moduleProviders = new Map<string, Map<string, ExplodedPreviewDeclaration>>();
  for (const declaration of index.declarations) {
    const key = nameKey(declaration.name);
    const group = declarations.get(key);
    if (group) group.push(declaration);
    else declarations.set(key, [declaration]);
    if (declaration.moduleTag && declaration.dataType) {
      const type = nameKey(declaration.dataType);
      const providers = moduleProviders.get(type) ?? new Map();
      providers.set(declaration.sourcePath, declaration);
      moduleProviders.set(type, providers);
    }
  }
  const dataTypes = new Map<string, L5XDataType | undefined>();
  let predefined: ReturnType<typeof createPredefinedDataTypes> | undefined;
  const unique = (values: readonly ExplodedPreviewDeclaration[]) => values.length === 1 ? values[0] : undefined;
  const lookup = (name: string, ownerPath: string | undefined, qualified = false) => {
    const matching = (declarations.get(nameKey(name)) ?? []).filter(item => item.kind !== 'dataType');
    const scoped = ownerPath === undefined ? [] : matching.filter(item => item.ownerPath === ownerPath);
    return qualified || scoped.length ? unique(scoped) : unique(matching.filter(item => item.scope === 'controller'));
  };
  const parseReference = (operand: string, scope?: string) => {
    const match = referencePath.exec(operand.replace(subscript, ''));
    if (!match) return undefined;
    const [, programName, root, memberPath] = match;
    const programs = programName ? index.programs.filter(program => program.nameAvailable !== false && nameKey(program.name) === nameKey(programName)) : [];
    const ownerPath = programName ? programs.length === 1 ? programs[0].sourcePath : undefined : scope;
    return { declaration: lookup(root, ownerPath, programName !== undefined), members: memberPath.split('.').slice(1) };
  };
  for (const operand of operands) {
    // Controller status flags have no physical declaration in an exported preview.
    if (systemBooleanOperand.test(operand)) {
      references.push({ operand, dataType: 'BOOL' });
      continue;
    }
    const reference = parseReference(operand, owner.sourcePath);
    if (!reference) continue;
    const { declaration } = reference;
    let { members } = reference;
    let target = declaration;
    const visited = new Set<ExplodedPreviewDeclaration>();
    while (target?.attributes.AliasFor) {
      if (visited.has(target)) { target = undefined; break; }
      visited.add(target);
      const alias = parseReference(target.attributes.AliasFor, target.ownerPath);
      if (alias?.members.length) members = alias.members.concat(members);
      target = alias?.declaration;
    }
    let dataType = target?.dataType;
    const moduleSources = new Map<string, ExplodedPreviewDeclaration>(target?.moduleTag ? [[target.sourcePath, target]] : []);
    let moduleCatalog: readonly NormalizedDataType[] | undefined;
    for (const member of members) {
      if (dataType === undefined) break;
      if (/^\d+$/.test(member) && bitContainer.test(dataType)) { dataType = 'BOOL'; continue; }
      const candidates = (declarations.get(nameKey(dataType)) ?? []).filter(item => item.kind === 'dataType');
      const type = unique(candidates);
      if (type) {
        if (!dataTypes.has(type.sourcePath)) dataTypes.set(type.sourcePath, await readDataType(type));
        const definitions = ensureArray(dataTypes.get(type.sourcePath)?.Members?.Member).filter(item => nameKey(item['@_Name'] ?? '') === nameKey(member));
        dataType = definitions.length === 1 ? definitions[0]['@_DataType'] : undefined;
      } else {
        const typeName = dataType;
        if (!candidates.length) {
          let changed = moduleCatalog === undefined;
          // Ordinary tags can use a module-defined type without naming its physical owner.
          // Known module operands retain their specific schema owner throughout the chain.
          if (!target?.moduleTag) for (const provider of moduleProviders.get(nameKey(typeName))?.values() ?? []) {
            if (!moduleSources.has(provider.sourcePath)) {
              moduleSources.set(provider.sourcePath, provider);
              changed = true;
            }
          }
          if (moduleSources.size && changed) moduleCatalog = await readModuleTypes([...moduleSources.values()]);
        }
        const moduleTypes = moduleCatalog?.filter(item => nameKey(item.name) === nameKey(typeName)) ?? [];
        const moduleType = moduleTypes.length === 1 ? moduleTypes[0] : undefined;
        const definitions = candidates.length || moduleTypes.length > 1 || moduleType?.resolution === 'Conflict' ? [] : moduleType?.members
          ?? (predefined ??= createPredefinedDataTypes()).find(item => nameKey(item.name) === nameKey(typeName))?.members ?? [];
        const aoi = index.aois.filter(item => item.nameAvailable !== false && nameKey(item.name) === nameKey(typeName));
        const parameters = aoi.length === 1 ? completeAOIParameters(index, aoi[0]) ?? [] : [];
        const matching = [...definitions, ...parameters].filter(item => nameKey(item.name) === nameKey(member));
        dataType = matching.length === 1 ? matching[0].dataType : undefined;
      }
    }
    references.push({ operand, declaration, dataType });
  }
}

/** Open one selected routine from an index and its verified, immutable source. */
export async function loadExplodedPreviewRoutine(
  source: VerifiedExplodedPreviewSource, index: ExplodedPreviewIndex, routineId: string, options?: LoadExplodedPreviewRoutineOptions,
): Promise<ExplodedPreviewRoutineResult> {
  const diagnostics: PreviewDiagnostic[] = [];
  const references: ExplodedPreviewRoutineReference[] = [];
  const owner = [...index.programs, ...index.aois].find(item => item.routines.some(candidate => candidate.id === routineId));
  const selected = owner?.routines.find(candidate => candidate.id === routineId);
  let structuredTextSources = selected?.structuredTextSources;
  if (structuredTextSources === undefined && selected?.structuredTextPath) {
    const path = selected.structuredTextPath;
    const parts = path.slice(path.lastIndexOf('/') + 1, -3).split('.');
    structuredTextSources = [{ path, ...(parts.length > 1 ? { onlineEditType: parts[1] } : {}) }];
  }
  let paths: Pick<ExplodedPreviewRoutineResult, 'sourcePath' | 'structuredTextPath' | 'structuredTextSources'
    | 'sourceElements' | 'sourceElementPath' | 'sourceIndexComplete'> = {
    sourcePath: selected?.sourcePath,
    structuredTextPath: structuredTextSources?.length === 1 ? structuredTextSources[0].path : undefined,
    ...(structuredTextSources?.length ? { structuredTextSources } : {}),
  };
  if (selected?.attributes && selected.attributes.Name === selected.name) {
    const sourceElementPath = '/Routine';
    paths = { ...paths, sourceElements: [{ sourcePath: sourceElementPath, name: 'Routine', attributes: { ...selected.attributes } }],
      sourceElementPath, sourceIndexComplete: false };
  }
  const fail = (code: string, path: string, message: string) => diagnostics.push({ code, path, message });
  if (!owner || !selected) {
    fail('UNKNOWN_PREVIEW_ROUTINE', '', 'The selected routine is absent from the preview index.');
    return { ...paths, diagnostics, references };
  }
  if (owner.nameAvailable === false) {
    fail('UNAVAILABLE_PREVIEW_OWNER_IDENTITY', owner.sourcePath, 'The selected routine requires an unambiguous declared owner name. Inspect its original file.');
    return { ...paths, diagnostics, references };
  }
  const { sourcePath, type } = selected;
  if (type !== 'RLL' && type !== 'ST' && type !== 'FBD') {
    fail('UNSUPPORTED_PREVIEW_ROUTINE', sourcePath, 'A graphical preview is unavailable for this routine.');
    return { ...paths, diagnostics, references };
  }
  const operation = createPreviewOperation(options);
  const bytesByPath = new Map<string, Uint8Array>();
  const inventory = new Map<string, PreviewSourceEntry & { supplierPath: string }>();
  const state: XmlAssemblyState = { diagnostics, files: new Map(), origins: new Map() };
  const snapshot = { operation, readRaw: (path: string) => bytesByPath.get(path) };
  const read = async (path: string) => {
    const entry = inventory.get(path);
    if (!entry || !Number.isSafeInteger(entry.sizeBytes) || entry.sizeBytes < 0) {
      fail('UNREADABLE_PREVIEW_ENTRY', path, 'The entry is absent or ambiguous in the verified inventory.');
      return false;
    }
    const { supplierPath, sizeBytes } = entry;
    operation.chargeBytes(sizeBytes, path);
    try {
      const bytes = await operation.wait(() => source.readBytes(supplierPath, { offset: 0, length: sizeBytes }), path);
      if (!(bytes instanceof Uint8Array) || bytes.length !== sizeBytes) throw new TypeError('Unexpected preview read length');
      bytesByPath.set(path, bytes);
      return true;
    } catch (error) {
      if (error instanceof PreviewOperationError) throw error;
      fail('UNREADABLE_PREVIEW_ENTRY', path, 'The entry could not supply its verified bytes.');
      return false;
    }
  };
  const reportOperationFailure = (error: PreviewOperationError, path: string) =>
    fail(error.issue.code ?? 'INVALID_PREVIEW_XML', error.issue.location?.path ?? path, error.issue.message);
  let routine: NormalizedRoutine | undefined;
  let instructionContext: InstructionContext | undefined;
  let structuredText: string | undefined;
  let comparisonDocument: PlcDocument | undefined;
  try {
    const entries = source.entries;
    operation.checkFileCount(entries.length);
    const indexed = indexPreviewEntries(entries, operation);
    for (const entry of indexed.entries) inventory.set(entry.path, entry);
    if (await read(sourcePath)) {
      const root = readXmlFile(snapshot, sourcePath, state, 5);
      const grouped = root?.grouped as L5XRoutine | undefined;
      const attributes = root && readRootAttributes(root, snapshot, ['Name', 'Type']);
      if (!root || root.name !== 'Routine' || !grouped || grouped['@_Name'] !== selected.name || grouped['@_Type'] !== type || !attributes) {
        fail('INVALID_PREVIEW_ROUTINE', sourcePath, 'The routine descriptor does not match the selected routine.');
        return { ...paths, diagnostics, references };
      }
      paths = { ...paths, sourceElements: root.decoded.sourceElements,
        sourceElementPath: root.decoded.sourceElements[0]?.sourcePath, sourceIndexComplete: false };
      if (type === 'RLL') {
        if (options?.comparisonSource) checkRungWork(grouped, operation, sourcePath);
        restoreRllNumbers(snapshot, root, state);
      }
      if (type === 'ST') {
        for (const sidecar of structuredTextSources ?? []) {
          if (!await read(sidecar.path)) return { ...paths, diagnostics, references };
          const text = restoreStructuredTextBody(snapshot, root, sidecar.path, state, sidecar.onlineEditType);
          if (text === undefined) return { ...paths, diagnostics, references };
          if (structuredTextSources?.length === 1) structuredText = text;
        }
      }
      const body = type === 'RLL' ? grouped.RLLContent : type === 'ST' ? grouped.STContent : grouped.FBDContent;
      if (body === undefined) {
        fail('UNRENDERABLE_PREVIEW_ROUTINE', sourcePath, 'The routine does not contain a renderable body.');
        return { ...paths, diagnostics, references };
      }
      if (type === 'FBD' && (ensureArray(grouped.FBDContent).length !== 1
        || Object.prototype.hasOwnProperty.call(ensureArray(grouped.FBDContent)[0], '@_OnlineEditType'))) {
        fail('UNSUPPORTED_FBD_ONLINE_EDIT', sourcePath, 'A preview is unavailable for repeated or online-edit FBD bodies.');
        return { ...paths, diagnostics, references };
      }
      const fbdContext = type === 'FBD' ? await selectedFBDContext(source, index, owner, grouped, inventory, operation, diagnostics) : undefined;
      routine = normalizeRoutine(grouped, fbdContext);
      operation.check(sourcePath);
      if (routine.rungs.some(rung => rung.raw.trim().replace(/;+$/, '') && rung.elements.length === 0)) {
        fail('UNRENDERABLE_PREVIEW_ROUTINE', sourcePath, 'The ladder routine contains an unparseable rung.');
        return { ...paths, diagnostics, references };
      }
      if (options?.comparisonSource) comparisonDocument = selectedRoutineComparisonDocument(routine, root.decoded, state, operation);
      // Selected XML and ST bytes are no longer needed after normalization.
      bytesByPath.clear();
      state.files.clear();
      state.origins.clear();
      state.textOrigins?.clear();
      const readDataType = async (declaration: ExplodedPreviewDeclaration): Promise<L5XDataType | undefined> => {
        const path = declaration.sourcePath;
        if (declaration.inline || !await read(path)) return undefined;
        try {
          const detail = readXmlFile(snapshot, path, state, 3);
          const grouped = detail?.grouped as L5XDataType | undefined;
          return detail?.name === 'DataType' && grouped?.['@_Name'] === declaration.name ? grouped : undefined;
        } finally {
          bytesByPath.delete(path);
          state.files.delete(path);
          state.origins.clear();
        }
      };
      const operands = routineOperands(index, owner, routine, operation, options?.comparisonSource ? paths.structuredTextPath ?? sourcePath : undefined);
      const readModuleTypes = createModuleTypeReader(source, inventory, operation, diagnostics, index.declarations);
      await resolveReferences(index, owner, operands, readDataType, readModuleTypes, references);
      operation.check(sourcePath);
    }
  } catch (error) {
    if (!(error instanceof PreviewOperationError)) throw error;
    // Invalid context XML does not invalidate an already normalized body.
    // Cancellation, resource limits and other operation failures still do.
    if (!['INVALID_XML', 'INVALID_PREVIEW_XML_ENCODING', 'INVALID_PREVIEW_XML_DECLARATION',
      'UNSUPPORTED_PREVIEW_XML_ENCODING', 'UNSAFE_XML_ENTITY'].includes(error.issue.code ?? '')) {
      routine = undefined;
      instructionContext = undefined;
      comparisonDocument = undefined;
    }
    reportOperationFailure(error, sourcePath);
  } finally {
    operation.dispose();
  }
  for (const reference of references) if (!reference.dataType) {
    fail('UNRESOLVED_PREVIEW_REFERENCE', sourcePath, `Could not resolve ${reference.operand} in this routine.`);
  }
  if (routine?.type === 'RLL' || routine?.type === 'FBD') {
    const types = new Map(references.map(reference => [reference.operand, reference.dataType]));
    const rll: RLLResolutionContext = {
      softwareRevision: index.softwareRevision, processorType: index.processorType, aois: declaredAOIs(index, routine, diagnostics),
      lookupOperandType: operand => types.get(operand) ?? (systemBooleanOperand.test(operand) ? 'BOOL' : undefined),
    };
    instructionContext = { instructionRegistry: createInstructionRegistry(rll), rll };
    if (routine.type === 'RLL') bindRoutineInstructions(routine, getRLLResolutionContext(instructionContext));
  }
  return { ...paths, routine, structuredText, instructionContext, diagnostics, references,
    ...(comparisonDocument ? { comparisonDocument } : {}) };
}
