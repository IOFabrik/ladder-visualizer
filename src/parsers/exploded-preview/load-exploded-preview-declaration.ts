import type { AOILocalTag, AOIParameter, NormalizedDataType, NormalizedProgramLocalTag, NormalizedProgramParameter, NormalizedTag } from '../../types';
import { normalizeAOILocalTag, normalizeAOIParameter, normalizeDataType, normalizeProgramLocalTags, normalizeProgramParameters, normalizeTag } from '../l5x/l5x-to-normalized';
import { ensureArray, type L5XDataType, type L5XLocalTag, type L5XParameter, type L5XTag, type L5XTagData } from '../l5x/l5x-types';
import { readConfigurationData } from '../l5x/l5x-configuration';
import type { XmlNode } from '../l5x/read-xml';
import type { ExplodedPreviewDeclaration, ExplodedPreviewIndex, VerifiedExplodedPreviewSource } from './index-exploded-preview';
import { indexPreviewEntries, type PreviewDiagnostic } from './inventory';
import { createPreviewOperation, PreviewOperationError, type PreviewOperationOptions } from './operation';

export type ExplodedPreviewDeclarationModel =
  | { readonly kind: 'tag'; readonly value: NormalizedTag }
  | { readonly kind: 'programParameter'; readonly value: NormalizedProgramParameter }
  | { readonly kind: 'programLocalTag'; readonly value: NormalizedProgramLocalTag }
  | { readonly kind: 'aoiParameter'; readonly value: AOIParameter }
  | { readonly kind: 'aoiLocalTag'; readonly value: AOILocalTag }
  | { readonly kind: 'dataType'; readonly value: NormalizedDataType };

export interface ExplodedPreviewDeclarationResult {
  readonly declaration?: ExplodedPreviewDeclaration;
  /** Actual captured owning file, including shared owners; projection positions are not original positions. */
  readonly sourcePath?: string;
  readonly ownerName?: string;
  readonly model?: ExplodedPreviewDeclarationModel;
  readonly diagnostics: readonly PreviewDiagnostic[];
}
export type LoadExplodedPreviewDeclarationOptions = PreviewOperationOptions;

const maxDeclarationBytes = 8 * 1024 * 1024;
const object = (value: unknown): value is XmlNode => typeof value === 'object' && value !== null && !Array.isArray(value);
const childNames = (node: XmlNode) => Object.keys(node).filter(name => !name.startsWith('@_') && !name.startsWith('#') && !name.startsWith('?'));
const sameIdentity = (left: ExplodedPreviewDeclaration, right: ExplodedPreviewDeclaration) =>
  left.sourcePath === right.sourcePath && left.ownerPath === right.ownerPath && left.scope === right.scope && left.kind === right.kind && left.name === right.name;

// These are the children consumed by existing value normalization. Unknown
// payload nodes must not turn into empty data/member arrays in a comparison.
const valueChildren: Readonly<Record<string, readonly string[]>> = {
  Data: ['DataValue', 'Array', 'Structure', 'AlarmAnalogParameters', 'AlarmDigitalParameters', 'AlarmConfig'],
  DefaultData: ['DataValue', 'Array', 'Structure', 'AlarmAnalogParameters', 'AlarmDigitalParameters', 'AlarmConfig'],
  Structure: ['DataValueMember', 'StructureMember', 'ArrayMember'],
  StructureMember: ['DataValueMember', 'StructureMember', 'ArrayMember'],
  Array: ['Element'], ArrayMember: ['Element'], Element: ['Structure'],
  AlarmConfig: ['Messages', 'AlarmClass', 'HMICmd'], Messages: ['Message'], Message: ['Text'],
  AlarmClass: ['Value', 'LocalizedDescription'], HMICmd: ['Value', 'LocalizedDescription'], LocalizedDescription: ['Value'],
  Members: ['Member'], Member: ['Description'],
  Description: ['Value', 'LocalizedDescription', 'LocalizedRevisionNote'], LocalizedRevisionNote: ['Value'],
  Comments: ['Comment'], Comment: ['Value', 'LocalizedComment'], LocalizedComment: ['Value'], Value: [],
};

function inspectValueContent(node: XmlNode, kind: ExplodedPreviewDeclaration['kind']): { unavailable: boolean; partial: boolean } {
  let partial = false;
  const represented = (value: unknown, element: string): boolean => {
    if (!object(value)) {
      if (element === 'Member') return false;
      return typeof value === 'string' && (!['Members', 'Comments'].includes(element) || !/[^ \t\r\n]/.test(value));
    }
    if (element === 'Member' && (typeof value['@_Name'] !== 'string' || !value['@_Name'].trim())) return false;
    if (['Members', 'Member', 'Comments'].includes(element) && ['#text', '#cdata'].some(name =>
      ensureArray(value[name]).some(text => /[^ \t\r\n]/.test(String(text))))) return false;
    if (element === 'Data' || element === 'DefaultData') {
      const configuration = readConfigurationData(value as L5XTagData);
      if (configuration) {
        partial ||= configuration.unsupportedPaths.length > 0;
        return configuration.values.length > 0;
      }
      partial ||= !['L5K', 'String', 'Decorated', 'Alarm'].includes(String(value['@_Format']));
    }
    return childNames(value).every(child => valueChildren[element]?.includes(child)
      && ensureArray(value[child]).every(item => represented(item, child)));
  };
  if (ensureArray(node.Description).some(value => !represented(value, 'Description'))
    || kind === 'dataType' && node.Members !== undefined && !represented(node.Members, 'Members')
    || kind !== 'dataType' && (Array.isArray(node.Comments) && kind !== 'localTag'
      || ensureArray(node.Comments).some(value => !represented(value, 'Comments')))) return { unavailable: true, partial };
  const data = [...ensureArray(node.Data), ...ensureArray(node.DefaultData)];
  const unavailable = data.some(value => {
    if (typeof value === 'string') partial = true;
    return !represented(value, 'Data');
  }) || ensureArray(node.ForceData).some(value => object(value) && childNames(value).length > 0);
  return { unavailable, partial };
}

/** Load one indexed declaration, never the complete preview or a shared owner's unrelated values. */
export async function loadExplodedPreviewDeclaration(
  source: VerifiedExplodedPreviewSource, index: ExplodedPreviewIndex, selected: ExplodedPreviewDeclaration,
  options?: LoadExplodedPreviewDeclarationOptions,
): Promise<ExplodedPreviewDeclarationResult> {
  const diagnostics: PreviewDiagnostic[] = [];
  const fail = (code: string, path: string, message: string) => diagnostics.push({ code, path, message });
  if (!index.available) {
    fail('UNAVAILABLE_PREVIEW_INDEX', '', 'A usable verified preview index is required to load a declaration.');
    return { diagnostics };
  }
  const matches = index.declarations.filter(item => sameIdentity(item, selected));
  if (matches.length !== 1) {
    fail('UNKNOWN_PREVIEW_DECLARATION', '', 'The selected declaration is absent or ambiguous in the preview index.');
    return { diagnostics };
  }
  const declaration = matches[0];
  const sourcePath = declaration.sourcePath;
  const owners = declaration.scope === 'controller' ? [] : [...index.programs, ...index.aois].filter(owner =>
    owner.sourcePath === declaration.ownerPath && owner.kind === declaration.scope);
  const ownerName = owners.length === 1 && owners[0].nameAvailable !== false ? owners[0].name : undefined;
  const result = { declaration, sourcePath, ownerName, diagnostics };
  if (owners.length === 1 && owners[0].nameAvailable === false) {
    fail('UNAVAILABLE_PREVIEW_OWNER_IDENTITY', owners[0].sourcePath, 'The selected declaration requires an unambiguous declared owner name. Inspect its original file.');
    return result;
  }
  if (declaration.moduleTag || declaration.scope !== 'controller' && owners.length !== 1
    || declaration.kind === 'dataType' && declaration.scope !== 'controller'
    || declaration.scope === 'controller' && declaration.kind !== 'tag' && declaration.kind !== 'dataType'
    || declaration.scope === 'aoi' && declaration.kind === 'tag') {
    fail('UNSUPPORTED_PREVIEW_DECLARATION', sourcePath, 'This declaration has no supported selected value model. Inspect its original file.');
    return result;
  }
  const operation = createPreviewOperation(options);
  try {
    operation.checkFileCount(source.entries.length);
    const inventory = indexPreviewEntries(source.entries, operation);
    const entries = inventory.entries.filter(entry => entry.path === sourcePath);
    if (entries.length !== 1 || !Number.isSafeInteger(entries[0].sizeBytes) || entries[0].sizeBytes < 0) throw new Error('Missing or ambiguous captured file');
    const entry = entries[0];
    let bytes: Uint8Array;
    if (declaration.inline) {
      if (!ownerName || declaration.kind === 'dataType' || !source.readXmlDeclaration) throw new Error('Selected declaration projection unavailable');
      bytes = await operation.wait(() => source.readXmlDeclaration!(entry.supplierPath, declaration.kind as 'tag' | 'localTag' | 'parameter', declaration.name, maxDeclarationBytes), sourcePath);
      if (!(bytes instanceof Uint8Array) || bytes.length === 0 || bytes.length > maxDeclarationBytes) throw new Error('Invalid selected declaration projection length');
      operation.chargeBytes(bytes.length, sourcePath);
    } else {
      if (entry.sizeBytes > maxDeclarationBytes) throw new Error('Selected declaration exceeds the response size limit');
      operation.chargeBytes(entry.sizeBytes, sourcePath);
      bytes = await operation.wait(() => source.readBytes(entry.supplierPath, { offset: 0, length: entry.sizeBytes }), sourcePath);
      if (!(bytes instanceof Uint8Array) || bytes.length !== entry.sizeBytes) throw new Error('Invalid selected declaration byte length');
    }
    const parsed = operation.decodeXml(new TextDecoder('utf-8', { fatal: true }).decode(bytes), sourcePath);
    if (!parsed.success || !parsed.data) { operation.check(sourcePath); throw new Error('Invalid declaration XML'); }
    if (parsed.data.sourceElements.some(item => item.name.includes(':') || Object.keys(item.attributes).some(name => name === 'xmlns' || name.startsWith('xmlns:')))) throw new Error('Namespaced declarations are unavailable');
    if (parsed.data.sourceElements.some(item => ['EncodedData', 'EncryptedData', 'ExternalContent'].includes(item.name))) throw new Error('Protected declaration content is unavailable');
    const roots = childNames(parsed.data.xml);
    if (roots.length !== 1 || !object(parsed.data.xml[roots[0]])) throw new Error('Invalid selected declaration root');
    const root = parsed.data.xml[roots[0]] as XmlNode;
    const elementName = declaration.kind === 'tag' ? 'Tag' : declaration.kind === 'parameter' ? 'Parameter' : declaration.kind === 'localTag' ? 'LocalTag' : 'DataType';
    let node: XmlNode;
    if (declaration.inline) {
      const ownerElement = declaration.scope === 'program' ? 'Program' : 'AddOnInstructionDefinition';
      const wrapperName = declaration.kind === 'tag' ? 'Tags' : declaration.kind === 'parameter' ? 'Parameters' : 'LocalTags';
      if (roots[0] !== ownerElement || root['@_Name'] !== ownerName || childNames(root).length !== 1 || childNames(root)[0] !== wrapperName) throw new Error('Selected declaration owner mismatch');
      const wrapper = root[wrapperName];
      if (!object(wrapper) || childNames(wrapper).length !== 1 || childNames(wrapper)[0] !== elementName) throw new Error('Invalid selected declaration collection');
      const declarations = ensureArray(wrapper[elementName]);
      if (declarations.length !== 1 || !object(declarations[0])) throw new Error('Ambiguous selected declaration');
      node = declarations[0];
    } else {
      if (roots[0] !== elementName) throw new Error('Selected declaration kind mismatch');
      node = root;
    }
    if (node['@_Name'] !== declaration.name || Object.entries(declaration.attributes).some(([name, value]) => node[`@_${name}`] !== value)) throw new Error('Selected declaration metadata mismatch');
    const content = inspectValueContent(node, declaration.kind);
    if (content.unavailable) throw new Error('The declaration contains an unavailable value or member body');
    let model: ExplodedPreviewDeclarationModel;
    if (declaration.kind === 'dataType') model = { kind: 'dataType', value: normalizeDataType(node as unknown as L5XDataType) };
    else if (declaration.kind === 'tag') model = { kind: 'tag', value: normalizeTag(node as unknown as L5XTag, declaration.scope === 'program' ? 'Program' : 'Controller', ownerName) };
    else if (declaration.scope === 'program' && declaration.kind === 'parameter') model = { kind: 'programParameter', value: normalizeProgramParameters(node as unknown as L5XParameter, ownerName!)[0] };
    else if (declaration.scope === 'program') model = { kind: 'programLocalTag', value: normalizeProgramLocalTags(node as unknown as L5XLocalTag, ownerName!)[0] };
    else if (declaration.kind === 'parameter') model = { kind: 'aoiParameter', value: normalizeAOIParameter(node as unknown as L5XParameter) };
    else model = { kind: 'aoiLocalTag', value: normalizeAOILocalTag(node as unknown as L5XLocalTag) };
    if (content.partial) {
      fail('PARTIAL_PREVIEW_DECLARATION', sourcePath, 'Some value representations are preserved without decoding. Only supported normalized fields are compared.');
    }
    operation.check(sourcePath);
    return { ...result, model };
  } catch (error) {
    if (error instanceof PreviewOperationError) fail(error.issue.code ?? 'INVALID_PREVIEW_DECLARATION', sourcePath, error.issue.message);
    else fail('UNREADABLE_PREVIEW_DECLARATION', sourcePath, 'The selected declaration could not supply a supported model. Inspect its captured original file.');
    return result;
  } finally {
    operation.dispose();
  }
}
