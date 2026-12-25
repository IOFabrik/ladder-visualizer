import { indexByName, nameKey, sameName } from '../names';
import { RLL_BUILT_IN_DEFINITIONS } from './catalog.generated';
import { getRLLControllerFamily as controllerFamily } from './controllers';
import type {
  RLLAOIDefinition, RLLBoundOperand, RLLDiagnostic, RLLInstructionBinding,
  RLLInstructionDefinition, RLLOperandDefinition, RLLPresentation,
  RLLResolutionContext, RLLSignature, RLLSourceInstruction,
} from './types';

function freeze<T>(value: T): T {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const key in value) freeze(value[key]);
    Object.freeze(value);
  }
  return value;
}

freeze(RLL_BUILT_IN_DEFINITIONS);

function softwareMajor(revision?: string): number | undefined {
  const match = revision?.match(/^(\d+)(?:\.\d+)*$/);
  return match ? Number(match[1]) : undefined;
}

function matchesType(type: string, documented: string): boolean {
  return sameName(type, documented) || (sameName(type, 'STRING') && documented === 'String type');
}

/** The definitions by software version and controller family, and then by mnemonic. */
const builtInDefinitions = new Map<string, Map<string, RLLInstructionDefinition>>();
for (const definition of RLL_BUILT_IN_DEFINITIONS) for (const family of definition.controllerFamilies ?? []) {
  const key = `${definition.softwareMajor}/${family}`;
  if (!builtInDefinitions.has(key)) builtInDefinitions.set(key, new Map());
  builtInDefinitions.get(key)!.set(definition.mnemonic, definition);
}
const definitionsOf = (context?: RLLResolutionContext): ReadonlyMap<string, RLLInstructionDefinition> | undefined =>
  builtInDefinitions.get(`${softwareMajor(context?.softwareRevision)}/${controllerFamily(context?.processorType)}`);

export function getApplicableRLLDefinitions(context?: RLLResolutionContext): readonly RLLInstructionDefinition[] {
  return [...definitionsOf(context)?.values() ?? []];
}

function aoiDefinition(aoi: RLLAOIDefinition): RLLInstructionDefinition {
  const instance: RLLOperandDefinition = { id: 'instance', label: 'Instance', types: [aoi.name] };
  const knownFlags = aoi.parameters.every((p) => typeof p.required === 'boolean');
  const parameters: RLLOperandDefinition[] = aoi.parameters.filter((p) => p.required === true).map((p) => ({
    id: `parameter:${p.name}`, label: p.name, required: p.required ?? null, ...(p.dataType ? { types: [p.dataType] } : {}),
    role: p.usage === 'InOut' ? 'inout' : p.usage === 'Input' ? 'input' : 'output',
  }));
  return freeze({
    id: `source-aoi:${aoi.name}`, mnemonic: aoi.name, displayName: aoi.name, ...(aoi.description ? { summary: aoi.description } : {}),
    category: 'aoi', symbolType: 'box',
    signatures: [{ kind: knownFlags ? 'fixed' : 'unresolved', operands: [instance, ...parameters],
      minimum: knownFlags ? parameters.length + 1 : 1,
      maximum: knownFlags ? parameters.length + 1 : Number.MAX_SAFE_INTEGER,
      ...(knownFlags ? {} : { boundPositions: [0] }) }],
  });
}

type SourceDefinitions = ReadonlyMap<string, RLLInstructionDefinition | undefined>;
const sourceDefinitions = new WeakMap<readonly RLLAOIDefinition[], SourceDefinitions>();
/** The definitions of a list of Add-On Instructions. All calls of one instruction share its definition. */
function sourceDefinitionsOf(aois: readonly RLLAOIDefinition[]): SourceDefinitions {
  const known = sourceDefinitions.get(aois);
  if (known) return known;
  const definitions = indexByName(aois.map(aoiDefinition), definition => definition.mnemonic);
  sourceDefinitions.set(aois, definitions);
  return definitions;
}

function rawOperands(instruction: RLLSourceInstruction): RLLBoundOperand[] {
  return instruction.operands.map((raw, sourceIndex) => ({
    sourceIndex, raw,
    ...(instruction.operandSpans?.[sourceIndex] ? { span: { ...instruction.operandSpans[sourceIndex] } } : {}),
  }));
}

/** Relay instructions have the same symbol in every version and on every controller. */
const RELAY_SYMBOLS: Partial<Record<string, Pick<RLLPresentation, 'symbolType' | 'category'>>> = {
  XIC: { symbolType: 'contact', category: 'input' },
  XIO: { symbolType: 'contact', category: 'input' },
  OTE: { symbolType: 'coil', category: 'output' },
  OTL: { symbolType: 'coil', category: 'output' },
  OTU: { symbolType: 'coil', category: 'output' },
};

const noDiagnostics: readonly RLLDiagnostic[] = Object.freeze([]);

function finish(
  instruction: RLLSourceInstruction,
  operands: RLLBoundOperand[],
  diagnostics: RLLDiagnostic[],
  definition?: RLLInstructionDefinition,
): RLLInstructionBinding {
  const partial = !!definition && (diagnostics.some((d) => d.severity === 'warning') || operands.some((o) => !o.operandId));
  // Contacts/coils have one display slot. Preserve every raw argument for malformed calls.
  const relay = operands.length === 1 ? RELAY_SYMBOLS[instruction.mnemonic] : undefined;
  // Most values come from the definition, which is frozen. Freezing only the new objects takes half the time of a search for them.
  for (const operand of operands) {
    if (operand.span) Object.freeze(operand.span);
    Object.freeze(operand);
  }
  return Object.freeze({
    status: definition ? partial ? 'partial' : 'resolved' : 'unavailable',
    ...(definition ? { definition } : {}), operands: Object.freeze(operands),
    diagnostics: diagnostics.length ? freeze(diagnostics) : noDiagnostics,
    presentation: Object.freeze({
      symbolType: relay?.symbolType ?? 'box',
      category: relay?.category ?? (definition?.symbolType === 'box' ? definition.category : 'other'),
      displayName: definition?.displayName ?? instruction.mnemonic,
      rows: Object.freeze(operands.map((operand) => Object.freeze({
        sourceIndex: operand.sourceIndex, label: operand.label ?? `Param ${operand.sourceIndex + 1}`,
        value: operand.raw, ...(operand.memberReference ? { memberReference: operand.memberReference } : {}),
      }))),
    }),
  });
}

function unavailableReason(instruction: RLLSourceInstruction, context?: RLLResolutionContext): RLLDiagnostic {
  let reason: RLLDiagnostic['reason'];
  if (!context?.softwareRevision) reason = 'missing-version';
  else if (!softwareMajor(context.softwareRevision) || ![34, 38].includes(softwareMajor(context.softwareRevision)!)) reason = 'unsupported-version';
  else if (!context.processorType) reason = 'missing-controller';
  else if (!controllerFamily(context.processorType)) reason = 'unsupported-controller';
  else reason = RLL_BUILT_IN_DEFINITIONS.some((d) => d.mnemonic === instruction.mnemonic) ? 'unsupported-context' : 'unknown-instruction';
  const detail = {
    'missing-version': 'the source software version is absent',
    'unsupported-version': 'the source software version has no reviewed runtime coverage',
    'missing-controller': 'the source controller type is absent',
    'unsupported-controller': 'the source controller family is unresolved',
    'unsupported-context': 'no definition is qualified for this version and controller',
    'unknown-instruction': 'no applicable definition is available',
  }[reason];
  return { code: 'RLL_METADATA_UNAVAILABLE', severity: 'info', reason,
    message: `RLL metadata for ${instruction.mnemonic} is unavailable: ${detail}. Raw arguments are preserved.`,
    ...(instruction.sourceSpan ? { span: { ...instruction.sourceSpan } } : {}) };
}

function typesOf(field: RLLOperandDefinition, family?: string): readonly string[] {
  return (field.typeAlternatives
    ? field.typeAlternatives.find((t) => family && t.controllerFamilies.includes(family))?.types : field.types) ?? [];
}

/** Resolve only applicable source-backed metadata; grammar/source remain intact on every path. */
export function resolveRLLInstruction(
  instruction: RLLSourceInstruction,
  context?: RLLResolutionContext,
): RLLInstructionBinding {
  let operands = rawOperands(instruction);
  const diagnostics: RLLDiagnostic[] = [];
  const source = context?.aois && sourceDefinitionsOf(context.aois), name = nameKey(instruction.mnemonic);
  const sourceAOI = source?.get(name);
  if (!sourceAOI && source?.has(name)) return finish(instruction, operands, [{ code: 'RLL_AMBIGUOUS_SIGNATURE', severity: 'warning',
    message: `Several source AOI definitions match ${instruction.mnemonic}; raw arguments are preserved.` }]);
  const definition = sourceAOI ?? definitionsOf(context)?.get(instruction.mnemonic);
  if (!definition) return finish(instruction, operands, [unavailableReason(instruction, context)]);
  const knownFirstType = instruction.operands.length ? context?.lookupOperandType?.(instruction.operands[0], 0) : undefined;
  let signatures = definition.signatures.filter((s) => !s.firstOperandTypes || !knownFirstType || s.firstOperandTypes.some((type) => matchesType(knownFirstType, type)));
  if (!signatures.length) signatures = definition.signatures.filter((s) => !s.firstOperandTypes);
  if (!signatures.length) {
    return finish(instruction, operands, [{ code: 'RLL_AMBIGUOUS_SIGNATURE', severity: 'warning', message: `No applicable reviewed ${instruction.mnemonic} signature is established by the available metadata and exported operand type.` }], definition);
  }
  if (sourceAOI && knownFirstType && !sameName(knownFirstType, sourceAOI.mnemonic)) {
    return finish(instruction, operands, [{ code: 'RLL_AOI_SIGNATURE_UNRESOLVED', severity: 'warning', sourceIndex: 0,
      message: `The exported instance type does not match AOI ${sourceAOI.mnemonic}.` }], definition);
  }
  const arityValid = signatures.filter((s) => instruction.operands.length >= s.minimum && instruction.operands.length <= s.maximum);
  if (!arityValid.length) diagnostics.push({ code: 'RLL_ARITY_MISMATCH', severity: 'warning',
    message: `${instruction.mnemonic} has ${instruction.operands.length} arguments; the reviewed signature does not accept that count.`,
    ...(instruction.sourceSpan ? { span: { ...instruction.sourceSpan } } : {}) });
  else signatures = arityValid;

  const first = signatures[0];
  const jsrCount = first.kind === 'jsr' ? instruction.operands[1] : undefined;
  const count = jsrCount !== undefined && /^\d+$/.test(jsrCount) ? Number(jsrCount) : undefined;
  const validCount = count !== undefined && Number.isSafeInteger(count) && count <= 40 && 2 + count <= instruction.operands.length && instruction.operands.length - 2 - count <= 40;
  if (first.kind === 'jsr' && !validCount) diagnostics.push({ code: 'RLL_INVALID_INPUT_COUNT', severity: 'warning', sourceIndex: 1,
    ...(instruction.operandSpans?.[1] ? { span: { ...instruction.operandSpans[1] } } : {}),
    message: 'The JSR input count does not establish a valid input/return partition; those arguments remain positional.' });

  const candidate = (signature: RLLSignature, index: number): RLLOperandDefinition | undefined => {
    if (sourceAOI && instruction.operands.length > signature.maximum && index > 0) return undefined;
    if (signature.kind === 'unresolved') {
      if (!signature.boundPositions?.includes(index)) return undefined;
      // Source AOI instance slots are explicit; built-in variant fields need an exported type.
      if (!sourceAOI && (!signature.firstOperandTypes || !knownFirstType)) return undefined;
      return signature.operands[index];
    }
    if (signature.boundPositions && !signature.boundPositions.includes(index)) return undefined;
    if (signature.kind === 'jsr') {
      if (index < 2) return signature.operands[index];
      if (!validCount) return undefined;
      const input = index < 2 + count!;
      const field = signature.operands[input ? 2 : 3];
      return field ? { ...field, id: `${field.id}:${input ? index - 2 : index - 2 - count!}`,
        label: `${field.label} ${input ? index - 1 : index - 1 - count!}` } : undefined;
    }
    if (signature.kind === 'variadic') {
      const field = signature.operands[0];
      return field ? { ...field, id: `${field.id}:${index}`, label: `${field.label} ${index + 1}` } : undefined;
    }
    return signature.operands[index];
  };
  const family = controllerFamily(context?.processorType);
  const typeKey = (types: readonly string[]) => JSON.stringify([...types].sort());
  operands = operands.map((raw, index) => {
    const fields = signatures.map((s) => candidate(s, index));
    const field = fields[0];
    if (!field || !fields.every((f) => f?.id === field.id && f.label === field.label)) return raw;
    const types = typesOf(field, family), others = fields.slice(1) as RLLOperandDefinition[];
    const sameTypes = others.every((f) => typeKey(typesOf(f, family)) === typeKey(types));
    const sameRole = others.every((f) => f.role === field.role);
    const sameAccess = others.every((f) => f.access === field.access);
    const sameMember = others.every((f) => f.member === field.member);
    if (!sameTypes || !sameRole || !sameAccess || !sameMember) diagnostics.push({
      code: 'RLL_AMBIGUOUS_SIGNATURE', severity: 'warning', sourceIndex: index,
      ...(raw.span ? { span: { ...raw.span } } : {}),
      message: `Applicable ${instruction.mnemonic} variants disagree on metadata for argument ${index + 1}; only their agreed identity is retained.`,
    });
    const structure = operands[0]?.raw;
    const bound: RLLBoundOperand = { ...raw, operandId: field.id, label: field.label };
    if (sameTypes && types.length) bound.types = types;
    if (sameRole && field.role) bound.role = field.role;
    if (sameAccess && field.access) bound.access = field.access;
    if (sameMember && field.member && structure && /^[A-Za-z_][A-Za-z0-9_:.[\],]*$/.test(structure)) bound.memberReference = `${structure}.${field.member}`;
    return bound;
  });
  if (operands.some((o) => !o.operandId) || first.kind === 'unresolved') diagnostics.push({
    code: sourceAOI ? 'RLL_AOI_SIGNATURE_UNRESOLVED' : 'RLL_UNRESOLVED_OPERAND', severity: 'warning',
    message: `Some ${instruction.mnemonic} argument identities are not established by the applicable evidence; their raw positions are preserved.`,
  });
  return finish(instruction, operands, diagnostics, definition);
}
