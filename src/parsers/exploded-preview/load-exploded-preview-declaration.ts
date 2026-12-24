import { createPredefinedDataTypes } from '../../data-types/predefined';
import type { AOILocalTag, AOIParameter, NormalizedDataType, NormalizedProgramLocalTag, NormalizedProgramParameter, NormalizedTag, PlcSourceElement } from '../../types';
import { createAOIDataType, normalizeAOILocalTag, normalizeAOIParameter, normalizeDataType, normalizeProgramLocalTags, normalizeProgramParameters, normalizeTag } from '../l5x/l5x-to-normalized';
import { ensureArray, type L5XDataType, type L5XLocalTag, type L5XParameter, type L5XTag, type L5XTagData } from '../l5x/l5x-types';
import { readConfigurationData } from '../l5x/l5x-configuration';
import { readXml, type XmlNode } from '../l5x/read-xml';
import type { ExplodedPreviewDeclaration, ExplodedPreviewIndex, VerifiedExplodedPreviewSource } from './index-exploded-preview';
import { indexPreviewEntries, type PreviewDiagnostic } from './inventory';
import { createPreviewOperation, PreviewOperationError, type PreviewOperationOptions } from './operation';
import { projectSelectedHeader } from './selected-header';
import { completeAOIParameters } from './selected-owner-scope';
import { createModuleTypeReader } from './module-type-reader';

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
  /** Only required type definitions; unrelated declarations and values are never loaded. */
  readonly dataTypeCatalog?: readonly NormalizedDataType[];
  /** Exported headers from this selected projection, with projection-local paths. */
  readonly sourceElements?: readonly PlcSourceElement[];
  readonly sourceElementPath?: string;
  readonly sourceIndexComplete?: false;
  readonly diagnostics: readonly PreviewDiagnostic[];
}
export type LoadExplodedPreviewDeclarationOptions = PreviewOperationOptions;

const maxDeclarationBytes = 8 * 1024 * 1024;
const maxExpandedElements = 16_384;
function boundedExpansion(model: object, sourceElements: readonly PlcSourceElement[], maxXmlNodes: number): boolean {
  // Raising the element limit raises this one too. Lowering it leaves the default.
  const maxObjects = Math.max(100_000, maxXmlNodes);
  const dimensionsFit = (dimensions: readonly number[]) => {
    let elements = 1;
    for (const dimension of dimensions) {
      if (!Number.isSafeInteger(dimension) || dimension < 0) return false;
      if (dimension > 0) elements *= dimension;
      if (elements > maxExpandedElements) return false;
    }
    return true;
  };
  for (const element of sourceElements) for (const name of ['Dimensions', 'Dimension']) {
    const raw = element.attributes[name];
    if (raw !== undefined && !dimensionsFit(raw.trim().replace(/^\[([\s\S]*)\]$/, '$1').split(/[,\s]+/).filter(Boolean).map(Number))) return false;
  }
  const pending: unknown[] = [model];
  let visited = 0;
  while (pending.length) {
    const current = pending.pop();
    if (!current || typeof current !== 'object') continue;
    if (++visited > maxObjects) return false;
    if (Array.isArray(current)) {
      if (current.length > maxExpandedElements) return false;
      for (const value of current) pending.push(value);
    } else for (const [name, value] of Object.entries(current)) {
      if (name === 'dimensions' && Array.isArray(value) && !dimensionsFit(value)) return false;
      pending.push(value);
    }
  }
  return true;
}

const object = (value: unknown): value is XmlNode => typeof value === 'object' && value !== null && !Array.isArray(value);
const childNames = (node: XmlNode) => Object.keys(node).filter(name => !name.startsWith('@_') && !name.startsWith('#') && !name.startsWith('?'));
const sameIdentity = (left: ExplodedPreviewDeclaration, right: ExplodedPreviewDeclaration) =>
  left.sourcePath === right.sourcePath && left.ownerPath === right.ownerPath && left.scope === right.scope && left.kind === right.kind && left.name === right.name;

// These are the children consumed by existing value normalization. Unknown
// payload nodes must not turn into empty supported data/member arrays.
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
    if (!object(value)) return typeof value === 'string' && element !== 'Member'
      && (!['Members', 'Comments'].includes(element) || !/[^ \t\r\n]/.test(value));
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
  let selectedSource: Pick<ExplodedPreviewDeclarationResult, 'sourceElements' | 'sourceElementPath' | 'sourceIndexComplete'> | undefined;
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
    // Reject declared expansion and raw object work before allocating normalized
    // values or expanding referenced datatype catalogs.
    if (!boundedExpansion(parsed.data.xml, parsed.data.sourceElements, operation.limits.maxXmlNodes)) {
      fail('OVERSIZED_PREVIEW_DECLARATION', sourcePath, 'The selected declaration exceeds the supported expansion size. Inspect its captured original file.');
      return result;
    }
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
      if (roots[0] !== ownerElement || !projectSelectedHeader(parsed.data, root, parsed.data.sourceElements[0]?.sourcePath, {Name:ownerName!}, operation, sourcePath)
        || childNames(root).length !== 1 || childNames(root)[0] !== wrapperName) throw new Error('Selected declaration owner mismatch');
      const wrapper = root[wrapperName];
      if (!object(wrapper) || childNames(wrapper).length !== 1 || childNames(wrapper)[0] !== elementName) throw new Error('Invalid selected declaration collection');
      const declarations = ensureArray(wrapper[elementName]);
      if (declarations.length !== 1 || !object(declarations[0])) throw new Error('Ambiguous selected declaration');
      node = declarations[0];
    } else {
      if (roots[0] !== elementName) throw new Error('Selected declaration kind mismatch');
      node = root;
    }
    const sourceElementPath = parsed.data.sourceElements.find(element => element.name === elementName)?.sourcePath;
    if (!projectSelectedHeader(parsed.data, node, sourceElementPath, {...declaration.attributes,Name:declaration.name}, operation, sourcePath)) throw new Error('Selected declaration metadata mismatch');
    selectedSource = { sourceElements: parsed.data.sourceElements, sourceElementPath, sourceIndexComplete: false };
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
      fail('PARTIAL_PREVIEW_DECLARATION', sourcePath, 'Some value representations are preserved without decoding. Only supported values can be displayed.');
    }
    const dataTypeCatalog: NormalizedDataType[] = [];
    const moduleSources = new Map<string, ExplodedPreviewDeclaration>();
    const moduleDefinitions = new Set<string>();
    const unresolvedModuleTypes = new Map<string, string>();
    let moduleCatalog: readonly NormalizedDataType[] = [];
    const readModuleTypes = createModuleTypeReader(source, new Map(inventory.entries.map(entry => [entry.path,entry])), operation, diagnostics, index.declarations);
    const moduleDefinition = (name:string) => {
      const matches = moduleCatalog.filter(type => type.name.toUpperCase() === name.toUpperCase());
      return matches.length === 1 && matches[0].resolution !== 'Conflict' && matches[0].resolution !== 'Unresolved' ? matches[0] : undefined;
    };
    const pending = [model.kind === 'dataType' ? model.value.name : model.value.dataType];
    const visited = new Set<string>();
    let predefined: NormalizedDataType[] | undefined;
    while (pending.length) {
      operation.check(sourcePath);
      const name = pending.shift();
      if (!name || visited.has(name.toUpperCase())) continue;
      visited.add(name.toUpperCase());
      let definition: NormalizedDataType | undefined;
      const candidates = index.declarations.filter(item => item.kind === 'dataType' && item.name.toUpperCase() === name.toUpperCase());
      try {
        if (model.kind === 'dataType' && model.value.name.toUpperCase() === name.toUpperCase()) definition = model.value;
        else if (candidates.length === 1) {
          const candidate = candidates[0];
          const entries = inventory.entries.filter(entry => entry.path === candidate.sourcePath);
          if (entries.length !== 1 || !Number.isSafeInteger(entries[0].sizeBytes) || entries[0].sizeBytes < 0 || entries[0].sizeBytes > maxDeclarationBytes) throw new Error('Unavailable datatype definition');
          const file = entries[0];
          operation.chargeBytes(file.sizeBytes, candidate.sourcePath);
          const bytes = await operation.wait(() => source.readBytes(file.supplierPath, { offset: 0, length: file.sizeBytes }), candidate.sourcePath);
          if (!(bytes instanceof Uint8Array) || bytes.length !== file.sizeBytes) throw new Error('Invalid datatype definition length');
          // A malformed context file must not discard the selected values.
          // Execution and resource failures still stop the whole operation.
          const parsed = readXml(new TextDecoder('utf-8', { fatal:true }).decode(bytes), {
            ...operation.options, resourceLimits: {
              ...operation.limits, maxXmlNodes: operation.limits.maxXmlNodes - operation.usage.xmlNodes,
            },
          });
          const issue = parsed.errors?.[0];
          if (issue && /(?:LIMIT_EXCEEDED|PARSE_CANCELLED|PARSE_TIMEOUT)$/.test(issue.code ?? '')) operation.stop(issue, candidate.sourcePath);
          operation.check(candidate.sourcePath);
          if (parsed.data) operation.chargeNodes(parsed.data.sourceElements.length, candidate.sourcePath);
          if (!parsed.success || !parsed.data || childNames(parsed.data.xml).length !== 1 || !object(parsed.data.xml.DataType)) throw new Error('Invalid datatype definition XML');
          const node = parsed.data.xml.DataType;
          if (!projectSelectedHeader(parsed.data, node, parsed.data.sourceElements[0]?.sourcePath, {...candidate.attributes,Name:candidate.name}, operation, candidate.sourcePath)
            || parsed.data.sourceElements.some(element => element.name.includes(':') || ['EncodedData','EncryptedData','ExternalContent'].includes(element.name)
              || Object.keys(element.attributes).some(name => name === 'xmlns' || name.startsWith('xmlns:')))
            || inspectValueContent(node,'dataType').unavailable) throw new Error('Unsupported datatype definition');
          definition = normalizeDataType(node as unknown as L5XDataType);
        } else if (!candidates.length) {
          const aois = index.aois.filter(owner => owner.name.toUpperCase() === name.toUpperCase());
          if (aois.length === 1) {
            const aoi = aois[0];
            const parameters = completeAOIParameters(index, aoi);
            if (parameters) {
              definition = createAOIDataType({ name:aoi.name, parameters:parameters.map(parameter => normalizeAOIParameter(
                Object.fromEntries(Object.entries(parameter.attributes).map(([name,value]) => [`@_${name}`,value])) as unknown as L5XParameter,
              )) });
              definition.provenance = [`${aoi.sourcePath}/Parameters`];
            }
          } else if (!aois.length) {
            const providers = index.declarations.filter(item => item.moduleTag && item.dataType?.toUpperCase() === name.toUpperCase());
            if (providers.length || moduleCatalog.some(type => type.name.toUpperCase() === name.toUpperCase())) {
              if (!source.readXmlSchema) throw new Error('A bounded module schema projection is required');
              let changed = false;
              for (const provider of providers) if (!moduleSources.has(provider.sourcePath)) {
                moduleSources.set(provider.sourcePath,provider);
                changed = true;
              }
              if (changed) {
                moduleCatalog = await readModuleTypes([...moduleSources.values()]);
                // A later required root can supply an earlier missing nested
                // type. Retry only when a new provider supplies its schema.
                for (const [key, unresolved] of unresolvedModuleTypes) if (moduleDefinition(unresolved)) {
                  visited.delete(key);
                  pending.push(unresolved);
                }
                for (const resolved of moduleDefinitions) pending.push(...(moduleDefinition(resolved)?.members.map(member => member.dataType) ?? []));
              }
              definition = moduleDefinition(name);
              if (definition) moduleDefinitions.add(name.toUpperCase());
            } else definition = name.toUpperCase() === 'BIT'
              ? { name:'BIT', class:'BuiltIn', category:'Predefined', resolution:'Atomic', members:[] }
              : (predefined ??= createPredefinedDataTypes()).find(type => type.name.toUpperCase() === name.toUpperCase());
            if (!definition) unresolvedModuleTypes.set(name.toUpperCase(), name);
          }
        }
        if (!definition) {
          if (!unresolvedModuleTypes.has(name.toUpperCase())) fail('UNAVAILABLE_PREVIEW_DATATYPE_CONTEXT', sourcePath, `The ${name} member definition is unavailable or ambiguous. Supported selected values remain available.`);
          continue;
        }
        unresolvedModuleTypes.delete(name.toUpperCase());
        dataTypeCatalog.push(definition);
        pending.push(...definition.members.map(member => member.dataType));
      } catch (error) {
        if (error instanceof PreviewOperationError) throw error;
        fail('UNAVAILABLE_PREVIEW_DATATYPE_CONTEXT', sourcePath, `The ${name} member definition could not be read. Supported selected values remain available.`);
      }
    }
    for (const name of unresolvedModuleTypes.values()) {
      fail('UNAVAILABLE_PREVIEW_DATATYPE_CONTEXT', sourcePath, `The ${name} member definition is unavailable or ambiguous. Supported selected values remain available.`);
    }
    const selectedTag = model.kind === 'tag' ? model.value : undefined;
    if (selectedTag?.dataType && !dataTypeCatalog.some(type =>
      type.name.toUpperCase() === selectedTag.dataType.toUpperCase() && type.resolution !== 'Unresolved' && type.resolution !== 'Conflict')) {
      fail('PREVIEW_MISSING_TYPE_DEFINITION', sourcePath, `The definition of ${selectedTag.dataType} is unavailable. Supported tag fields remain inspectable.`);
    }
    for (let position = dataTypeCatalog.length - 1; position >= 0; position--) {
      const type = dataTypeCatalog[position];
      if (!moduleDefinitions.has(type.name.toUpperCase())) continue;
      const current = moduleDefinition(type.name);
      if (!current) {
        dataTypeCatalog.splice(position,1);
        fail('UNAVAILABLE_PREVIEW_DATATYPE_CONTEXT', sourcePath, `The ${type.name} member definition is unavailable or ambiguous. Supported selected values remain available.`);
      } else dataTypeCatalog[position] = { ...current, provenance:current.provenance?.map(origin => {
        const provider = [...moduleSources.values()].find(provider => origin.startsWith(`Modules/${provider.moduleTag!.moduleName}/`));
        return provider ? provider.sourcePath + origin.slice(`Modules/${provider.moduleTag!.moduleName}`.length) : origin;
      }) };
    }
    operation.check(sourcePath);
    if (!boundedExpansion({ model, dataTypeCatalog }, parsed.data.sourceElements, operation.limits.maxXmlNodes)) {
      fail('OVERSIZED_PREVIEW_DECLARATION', sourcePath, 'The selected declaration exceeds the supported expansion size. Inspect its captured original file.');
      return { ...result, ...selectedSource };
    }
    return { ...result, ...selectedSource, model, dataTypeCatalog };
  } catch (error) {
    if (error instanceof PreviewOperationError) fail(error.issue.code ?? 'INVALID_PREVIEW_DECLARATION', sourcePath, error.issue.message);
    else fail('UNREADABLE_PREVIEW_DECLARATION', sourcePath, 'The selected declaration could not supply a supported model. Inspect its captured original file.');
    return { ...result, ...selectedSource };
  } finally {
    operation.dispose();
  }
}
