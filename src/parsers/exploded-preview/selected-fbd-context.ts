import { normalizeRoutine } from '../l5x/l5x-to-normalized';
import { ensureArray, type L5XAddOnInstruction, type L5XParameter, type L5XRoutine, type L5XTagData } from '../l5x/l5x-types';
import { readXml, type XmlNode } from '../l5x/read-xml';
import type { PreviewDiagnostic, PreviewSourceEntry } from './inventory';
import type { ExplodedPreviewDeclaration, ExplodedPreviewIndex, ExplodedPreviewOwner, VerifiedExplodedPreviewSource } from './index-exploded-preview';
import { PreviewOperationError, type PreviewOperation } from './operation';
import { classifyPath } from './v2/layout';

type FBDContext = NonNullable<Parameters<typeof normalizeRoutine>[1]>;
const maxSchemaBytes = 256 * 1024;
const object = (value: unknown): value is XmlNode => typeof value === 'object' && value !== null && !Array.isArray(value);

/** Build just the context used by blocks and AOIs in one selected FBD body. */
export async function selectedFBDContext(
  source: VerifiedExplodedPreviewSource, index: ExplodedPreviewIndex, owner: ExplodedPreviewOwner, routine: L5XRoutine,
  inventory: ReadonlyMap<string, PreviewSourceEntry & { supplierPath: string }>, operation: PreviewOperation, diagnostics: PreviewDiagnostic[],
): Promise<FBDContext> {
  const sheets = ensureArray(ensureArray(routine.FBDContent)[0]?.Sheet);
  const calledAOIs = new Set(sheets.flatMap(sheet => ensureArray(sheet.AddOnInstruction).map(aoi => aoi['@_Name'])));
  const aoiDefinitions = new Map<string, L5XAddOnInstruction>();
  for (const name of calledAOIs) {
    const matching = index.aois.filter(aoi => aoi.name === name && aoi.nameAvailable !== false);
    if (matching.length !== 1) continue;
    const aoi = matching[0];
    const parameters = index.declarations.filter(item => item.ownerPath === aoi.sourcePath && item.kind === 'parameter')
      .map(parameter => Object.fromEntries(Object.entries(parameter.attributes).map(([key, value]) => [`@_${key}`, value])) as unknown as L5XParameter);
    aoiDefinitions.set(aoi.name, { '@_Name': aoi.name, Parameters: { Parameter: parameters } });
  }

  const readSchema = async (declaration: ExplodedPreviewDeclaration): Promise<L5XTagData[]> => {
    const { sourcePath: path, kind, name } = declaration;
    try {
      const entry = inventory.get(path);
      if (!entry || !source.readXmlDeclarationSchema || kind === 'dataType') throw new Error('Schema projection unavailable');
      const bytes = await operation.wait(() => source.readXmlDeclarationSchema!(entry.supplierPath, kind, name, maxSchemaBytes), path);
      if (!(bytes instanceof Uint8Array) || bytes.length === 0 || bytes.length > maxSchemaBytes) throw new Error('Invalid schema projection length');
      operation.chargeBytes(bytes.length, path);
      const content = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
      const parsed = readXml(content, { ...operation.options, resourceLimits: {
        ...operation.limits, maxXmlNodes: operation.limits.maxXmlNodes - operation.usage.xmlNodes,
      } });
      operation.check(path);
      if (!parsed.success || !parsed.data) {
        const issue = parsed.errors?.[0];
        if (issue && /(?:LIMIT_EXCEEDED|PARSE_CANCELLED|PARSE_TIMEOUT)$/.test(issue.code ?? '')) {
          operation.stop(issue, path);
          operation.check(path);
        }
        throw new Error('Invalid schema projection XML');
      }
      operation.chargeNodes(parsed.data.sourceElements.length, path);
      const roots = Object.entries(parsed.data.xml).filter(([key]) => !key.startsWith('?') && !key.startsWith('#'));
      if (roots.length !== 1 || !object(roots[0][1])) throw new Error('Invalid schema projection root');
      const rootName = roots[0][0], root = roots[0][1];
      const elementName = kind === 'tag' ? 'Tag' : kind === 'localTag' ? 'LocalTag' : 'Parameter';
      let candidates: unknown[];
      if (declaration.inline) {
        const selectedOwner = [...index.programs, ...index.aois].find(item => item.sourcePath === declaration.ownerPath);
        const expectedRoot = selectedOwner?.kind === 'program' ? 'Program' : 'AddOnInstructionDefinition';
        if (!selectedOwner || rootName !== expectedRoot || root['@_Name'] !== selectedOwner.name) throw new Error('Schema owner mismatch');
        const wrapper = root[kind === 'tag' ? 'Tags' : kind === 'localTag' ? 'LocalTags' : 'Parameters'];
        if (!object(wrapper)) throw new Error('Invalid schema declaration collection');
        candidates = ensureArray(wrapper[elementName]);
      } else {
        if (rootName !== elementName) throw new Error('Schema declaration kind mismatch');
        candidates = [root];
      }
      if (candidates.length !== 1 || !object(candidates[0]) || candidates[0]['@_Name'] !== name) throw new Error('Schema declaration mismatch');
      return ensureArray(candidates[0][kind === 'tag' ? 'Data' : 'DefaultData']).filter(object) as L5XTagData[];
    } catch (error) {
      if (error instanceof PreviewOperationError) throw error;
      diagnostics.push({ code: 'UNREADABLE_PREVIEW_FBD_SCHEMA', path,
        message: `The member schema for ${name} could not be read. Its block remains unavailable.` });
      return [];
    }
  };

  const ownScope: FBDContext['blockOperandScopes'][number] = new Map();
  const controllerScope: FBDContext['blockOperandScopes'][number] = new Map();
  const ownerDirectory = classifyPath(owner.sourcePath).entry.owner?.directory;
  const unavailableScope = index.diagnostics.some(issue => {
    if (!['INVALID_PREVIEW_METADATA', 'UNAVAILABLE_PREVIEW_ENTITY_IDENTITY', 'UNAVAILABLE_PREVIEW_OWNER_IDENTITY', 'UNAVAILABLE_PREVIEW_DECLARATION_SCOPE'].includes(issue.code)) return false;
    if (issue.path === owner.sourcePath) return true;
    const route = classifyPath(issue.path).entry;
    return ownerDirectory !== undefined && route.collection === 'Tags' && route.owner?.directory === ownerDirectory;
  });
  const operands = new Set(sheets.flatMap(sheet => ensureArray(sheet.Block).map(block => block['@_Operand'])));
  if (unavailableScope && [...operands].some(operand => operand !== undefined)) diagnostics.push({
    code: 'UNAVAILABLE_PREVIEW_FBD_SCOPE', path: owner.sourcePath,
    message: 'The owning declaration metadata is incomplete. Block operands remain unresolved instead of using another scope.',
  });
  for (const operand of operands) {
    if (operand === undefined || unavailableScope) continue;
    const own = index.declarations.filter(item => item.name === operand && item.ownerPath === owner.sourcePath
      && (item.kind === 'localTag' || owner.kind === 'program' && item.kind === 'tag'));
    const candidates = own.length ? own : owner.kind === 'program'
      ? index.declarations.filter(item => item.name === operand && item.scope === 'controller' && item.kind === 'tag') : [];
    const scope = own.length || owner.kind === 'aoi' ? ownScope : controllerScope;
    // Retain ambiguous or unreadable declarations so they cannot expose an
    // identically named declaration from a lower scope.
    scope.set(operand, await Promise.all(candidates.map(async declaration => ({ name: declaration.name,
      data: candidates.length === 1 ? await readSchema(declaration) : [],
    }))));
  }
  return { softwareRevision: index.softwareRevision, processorType: index.processorType, aoiDefinitions,
    blockOperandScopes: owner.kind === 'program' ? [ownScope, controllerScope] : [ownScope] };
}
