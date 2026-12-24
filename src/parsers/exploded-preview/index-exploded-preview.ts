import { SaxesParser, type SaxesTagNS } from 'saxes';
import type { NormalizedModule, NormalizedRoutineType } from '../../types';
import { normalizeModule } from '../l5x/l5x-to-normalized';
import type { L5XModule, L5XPort } from '../l5x/l5x-types';
import { previewInventory, type PreviewDiagnostic, type PreviewSourceEntry } from './inventory';
import { createPreviewOperation, PreviewOperationError, type PreviewOperation, type PreviewOperationOptions } from './operation';
import { classifyPath, optionsPath, readPreviewV2Options, type PreviewLayoutEntry } from './v2/layout';
import { groupedAttribute } from './v2/shared/read-root-attributes';
import { compareProducerNames } from './v2/shared/read-xml-collection';

/** A byte range relative to the beginning of an original preview file. */
export interface ExplodedPreviewByteRange {
  readonly offset: number;
  readonly length: number;
}

export type ExplodedPreviewPropertyKind = 'controller' | 'program' | 'aoi' | 'task' | 'module';
export interface ExplodedPreviewPropertyEntry {
  readonly kind: ExplodedPreviewPropertyKind;
  readonly name: string;
  readonly sourcePath: string;
  readonly attributes: Readonly<Record<string, string>>;
  /** Set when the file holds a protected program or AOI: the attributes of its EncodedData element. */
  readonly protectedAttributes?: Readonly<Record<string, string>>;
  /** Value-free module root/port/bus metadata for the canonical hierarchy, not selected details or exported-value evidence. */
  readonly moduleTopology?: NormalizedModule;
}

/** Adapter over one immutable, already verified v2 preview revision. */
export interface VerifiedExplodedPreviewSource {
  readonly entries: readonly PreviewSourceEntry[];
  /** Rebind cancellation only; retain the same immutable files and projections. */
  withSignal?(signal: AbortSignal): VerifiedExplodedPreviewSource;
  /** Return exactly the requested bytes from this revision, or reject the read. */
  readBytes(path: string, range: ExplodedPreviewByteRange): Promise<Uint8Array>;
  /** Optionally return the exact UTF-8 XML prefix through the first opening tag, at most maxBytes. */
  readXmlHeader?(path: string, maxBytes: number): Promise<Uint8Array>;
  /**
   * Optionally return at most maxBytes of UTF-8 XML containing the root,
   * selected paths and their ancestors, with attributes and no text.
   * Reject unsupported requested owner-declaration metadata rather than erasing
   * evidence into an apparently empty supported collection.
   */
  readXmlMetadata?(path: string, selectedPaths: readonly string[], maxBytes: number): Promise<Uint8Array>;
  /** Optionally return a bounded module schema projection without text, I/O values, or scalar array elements. */
  readXmlSchema?(path: string, maxBytes: number): Promise<Uint8Array>;
  /**
   * Optionally return the selected declaration's bounded member schema. The
   * projection retains names, types and ordering without scalar values or text.
   * Shared owner files include only the named declaration and its ancestors.
   */
  readXmlDeclarationSchema?(path: string, kind: 'tag' | 'parameter' | 'localTag', name: string, maxBytes: number): Promise<Uint8Array>;
  /**
   * Optionally return the original owner envelope with only the named inline
   * declaration and its untouched value bodies, bounded by maxBytes.
   * Complete owning originals are read separately when explicitly requested.
   */
  readXmlDeclaration?(path: string, kind: 'tag' | 'localTag' | 'parameter', name: string, maxBytes: number): Promise<Uint8Array>;
  /** Return only the selected definition's supported property subtrees, excluding declarations and value bodies. */
  readXmlProperties?(path: string, kind: ExplodedPreviewPropertyKind, maxBytes: number): Promise<Uint8Array>;
}

export interface ExplodedPreviewRoutineEntry {
  /** Exact root attributes captured by the metadata index, including unsupported routine kinds. */
  readonly attributes?: Readonly<Record<string, string>>;
  /** The original descriptor path uniquely identifies this routine within the revision. */
  readonly id: string;
  readonly name: string;
  readonly type: NormalizedRoutineType;
  readonly sourcePath: string;
  readonly structuredTextPath?: string;
  readonly structuredTextSources?: readonly { readonly path: string; readonly onlineEditType?: string }[];
}

export interface ExplodedPreviewOwner {
  readonly kind: 'program' | 'aoi';
  readonly name: string;
  /** False when name is only a physical navigation fallback or is ambiguous in this owner kind. */
  readonly nameAvailable?: boolean;
  readonly sourcePath: string;
  readonly routines: readonly ExplodedPreviewRoutineEntry[];
  /** Exported collection headers, including empty collections. Undefined means unavailable metadata. */
  readonly declarationCollections?: readonly OwnerDeclarationKind[];
  /** Collections containing declarations without a logical name. */
  readonly unavailableDeclarationIdentities?: readonly OwnerDeclarationKind[];
}

export interface ExplodedPreviewTask {
  readonly name: string;
  readonly scheduledPrograms: readonly string[];
  readonly sourcePath: string;
}

export interface ExplodedPreviewDeclaration {
  readonly kind: 'tag' | 'parameter' | 'localTag' | 'dataType';
  readonly name: string;
  readonly dataType?: string;
  readonly scope: 'controller' | 'program' | 'aoi';
  readonly ownerPath?: string;
  readonly sourcePath: string;
  /** The declaration shares its source file with other declarations. */
  readonly inline?: true;
  /** Compact relationship only; detailed configuration remains selected-item data. */
  readonly motion?: {
    readonly kind: 'group' | 'axis' | 'coordinateSystem';
    readonly membership: 'named' | 'ungrouped' | 'unavailable';
    readonly groupName?: string;
  };
  readonly moduleTag?: {
    readonly moduleName: string;
    readonly direction: 'I' | 'O' | 'C';
    readonly suffix: string;
    readonly connectionName?: string;
  };
  readonly attributes: Readonly<Record<string, string>>;
}

export interface ExplodedPreviewIndex {
  /** Whether the v2 layout can be shown as an Organizer. Originals are still available through the caller. */
  readonly available: boolean;
  readonly controllerName?: string;
  readonly softwareRevision?: string;
  readonly processorType?: string;
  readonly tasks: readonly ExplodedPreviewTask[];
  readonly programs: readonly ExplodedPreviewOwner[];
  readonly unscheduledPrograms: readonly ExplodedPreviewOwner[];
  readonly aois: readonly ExplodedPreviewOwner[];
  readonly declarations: readonly ExplodedPreviewDeclaration[];
  /** Missing on older indexes; absence of this field never proves an entity absent. */
  readonly propertyEntries?: readonly ExplodedPreviewPropertyEntry[];
  readonly diagnostics: readonly PreviewDiagnostic[];
}

export type IndexExplodedPreviewOptions = PreviewOperationOptions;

type Attributes = Readonly<Record<string, string>>;
interface Metadata {
  get(path: string): readonly Attributes[] | undefined;
  readonly moduleTags: readonly ExplodedPreviewDeclaration[];
  readonly moduleTopology?: NormalizedModule;
  readonly moduleTopologyIssue?: true;
  readonly unavailableDeclarations?: boolean;
  readonly moduleAddressIssue?: 'AMBIGUOUS_PREVIEW_MODULE_ADDRESS' | 'INVALID_PREVIEW_MODULE_ADDRESS';
}
type LayoutFile = PreviewLayoutEntry & { readonly sizeBytes: number; readonly supplierPath: string };
type ReadRange = (entry: LayoutFile, offset: number, length: number) => Promise<Uint8Array>;
type ReadHeader = (entry: LayoutFile, maxBytes: number) => Promise<Uint8Array>;
type ReadMetadataProjection = (entry: LayoutFile, selectedPaths: readonly string[], maxBytes: number) => Promise<Uint8Array>;

const maxHeaderBytes = 16 * 1024;
const maxMetadataProjectionBytes = 256 * 1024;
const routineTypes = new Set<string>(['RLL', 'ST', 'FBD', 'SFC', 'Typeless', 'External', 'Encrypted']);
const stem = (path: string) => path.slice(path.lastIndexOf('/') + 1, path.lastIndexOf('.'));
const rootReadComplete = Symbol('root read complete');
const attributesOf = (tag: SaxesTagNS): Attributes => Object.freeze(Object.fromEntries(Object.values(tag.attributes)
  .filter(attribute => !attribute.uri).map(attribute => [attribute.local, groupedAttribute(attribute.value)])));
class ProtectedDefinitionError extends Error {
  constructor(root: string, readonly attributes: Attributes) { super(`Expected an unqualified ${root} XML element.`); }
}

/** Read XML events without building trees or normalizing values. An empty selection reads only the root start tag. */
async function readMetadata(
  read: ReadRange, readHeader: ReadHeader | undefined, readProjection: ReadMetadataProjection | undefined, operation: PreviewOperation,
  entry: LayoutFile, root: string, paths: readonly string[], stopAt?: string,
): Promise<Metadata> {
  const headerOnly = paths.length === 0;
  const chunkSize = stopAt !== undefined ? 256 : 16 * 1024;
  const end = stopAt !== undefined ? Math.min(entry.sizeBytes, maxHeaderBytes) : entry.sizeBytes;
  const selected = new Map<string, Attributes[]>(['', ...paths].map(path => [path, []]));
  const decoder = new TextDecoder('utf-8', { fatal: true });
  const parser = new SaxesParser({ xmlns: true });
  const stack: string[] = [];
  const attributeStack: Attributes[] = [];
  const moduleTags: ExplodedPreviewDeclaration[] = [];
  const modulePorts: L5XPort[] = [];
  let modulePortsSeen = false;
  const declarationCollections = new Map(Object.keys(ownerDeclarations).map(path => path.split('/') as [string, string]));
  const inspectOwnerDeclarations = (root === 'Program' || root === 'AddOnInstructionDefinition') && paths.some(path => path in ownerDeclarations);
  // Existing projections already retain these ancestors of the selected declarations.
  if (inspectOwnerDeclarations) for (const collection of declarationCollections.keys()) selected.set(collection, []);
  let unavailableDeclarations = false;
  let moduleTag: { depth: number; attributes: Attributes; metadata: NonNullable<ExplodedPreviewDeclaration['moduleTag']>; types: Set<string> } | undefined;
  parser.on('doctype', () => { throw new Error('XML document type declarations are unsupported.'); });
  parser.on('xmldecl', ({ version, encoding }) => {
    if (version !== '1.0' || (encoding && !/^utf-8$/i.test(encoding))) {
      throw new Error('Preview metadata requires UTF-8 XML 1.0.');
    }
  });
  parser.on('opentag', tag => {
    operation.chargeNodes(1, entry.path);
    if (stack.length >= operation.limits.maxXmlDepth) throw new Error('Preview metadata exceeds the XML depth limit.');
    if (stack.length === 0 && !tag.uri && tag.local === 'EncodedData') throw new ProtectedDefinitionError(root, attributesOf(tag));
    if (stack.length === 0 && (tag.local !== root || tag.uri)) throw new Error(`Expected an unqualified ${root} XML element.`);
    if (root === 'Module' && paths.includes('Ports/Port/Bus') && stack.length) {
      const parentPath = stack.slice(1).join('/');
      if (stack.length === 1 && (['EncodedData', 'EncryptedData', 'ExternalContent'].includes(tag.local)
        || tag.local === 'Ports' && (tag.uri || modulePortsSeen))
        || parentPath === 'Ports' && (tag.local !== 'Port' || tag.uri)
        || parentPath === 'Ports/Port' && (tag.local !== 'Bus' || tag.uri || !!modulePorts[modulePorts.length - 1]?.Bus)
        || parentPath === 'Ports/Port/Bus') throw new Error('Module topology metadata contains unsupported content.');
      if (stack.length === 1 && tag.local === 'Ports') modulePortsSeen = true;
    }
    if (root === 'Task' && paths.includes('ScheduledPrograms/ScheduledProgram') && stack.length) {
      const parentPath = stack.slice(1).join('/');
      if (stack.length === 1 && (tag.local === 'ScheduledPrograms' && tag.uri || ['EncodedData', 'EncryptedData', 'ExternalContent'].includes(tag.local))
        || parentPath === 'ScheduledPrograms' && (tag.local !== 'ScheduledProgram' || tag.uri)
        || parentPath === 'ScheduledPrograms/ScheduledProgram') throw new Error('Task schedule metadata contains unsupported content.');
    }
    if (inspectOwnerDeclarations) {
      if (stack.length === 1 && (declarationCollections.has(tag.local) && tag.uri
        || ['EncodedData', 'EncryptedData', 'ExternalContent'].includes(tag.local))) unavailableDeclarations = true;
      const expectedDeclaration = stack.length === 2 ? declarationCollections.get(stack[1]) : undefined;
      if (expectedDeclaration && (tag.local !== expectedDeclaration || tag.uri)) unavailableDeclarations = true;
    }
    stack.push(tag.uri ? `{${tag.uri}}${tag.local}` : tag.local);
    const path = stack.slice(1).join('/');
    const attributes = attributesOf(tag);
    attributeStack.push(attributes);
    const matches = selected.get(path);
    if (matches) matches.push(attributes);
    if (root === 'Module') {
      if (path === 'Ports/Port') modulePorts.push(Object.fromEntries(Object.entries(attributes).map(([key, value]) => [`@_${key}`, value])) as unknown as L5XPort);
      if (path === 'Ports/Port/Bus') modulePorts[modulePorts.length - 1].Bus = Object.fromEntries(Object.entries(attributes).map(([key, value]) => [`@_${key}`, value]));
      const direction = path === 'Communications/ConfigTag' ? 'C'
        : path === 'Communications/Connections/Connection/InputTag' ? 'I'
          : path === 'Communications/Connections/Connection/OutputTag' ? 'O' : undefined;
      const moduleName = attributeStack[0].Name;
      if (direction && moduleName) {
        const connection = direction === 'C' ? undefined : attributeStack[attributeStack.length - 2];
        const suffix = attributes.Suffix ?? connection?.[direction === 'I' ? 'InputTagSuffix' : 'OutputTagSuffix'] ?? direction;
        moduleTag = { depth: stack.length, attributes, types: new Set(), metadata: {
          moduleName, direction, suffix, ...(connection?.Name ? { connectionName: connection.Name } : {}),
        } };
      } else if (moduleTag && (tag.local === 'Structure' || tag.local === 'Array') && stack.length === moduleTag.depth + 2
        && attributeStack[attributeStack.length - 2].Format === 'Decorated' && attributes.DataType) {
        moduleTag.types.add(attributes.DataType);
      }
    }
    if (path === stopAt) throw rootReadComplete;
  });
  parser.on('closetag', () => {
    if (moduleTag?.depth === stack.length) {
      const { metadata, attributes, types } = moduleTag;
      const dataType = attributes.DataType ?? (types.size === 1 ? [...types][0] : undefined);
      const item = declaration({ ...attributes, Name: `${metadata.moduleName}:${metadata.suffix}`, ...(dataType ? { DataType: dataType } : {}) }, 'tag', entry.path, undefined, true);
      if (item) moduleTags.push(Object.freeze({ ...item, moduleTag: Object.freeze(metadata) }));
      moduleTag = undefined;
    }
    stack.pop();
    attributeStack.pop();
  });
  const scheduleText = (text: string) => {
    if (inspectOwnerDeclarations && (stack.length === 1 || stack.length === 2 && declarationCollections.has(stack[1]))
      && /[^ \t\r\n]/.test(text)) unavailableDeclarations = true;
    if (root === 'Module' && paths.includes('Ports/Port/Bus') && stack.length && /[^ \t\r\n]/.test(text)) {
      const path = stack.slice(1).join('/');
      if (!path || path === 'Ports' || path === 'Ports/Port' || path === 'Ports/Port/Bus') throw new Error('Module topology metadata contains unavailable text.');
    }
    if (root !== 'Task' || !paths.includes('ScheduledPrograms/ScheduledProgram') || !stack.length || !/[^ \t\r\n]/.test(text)) return;
    const path = stack.slice(1).join('/');
    if (!path || path === 'ScheduledPrograms' || path === 'ScheduledPrograms/ScheduledProgram') throw new Error('Task schedule metadata contains unavailable text.');
  };
  parser.on('text', scheduleText);
  parser.on('cdata', scheduleText);
  try {
    if (readProjection && stopAt === undefined && paths.length > 0) {
      parser.write(decoder.decode(await readProjection(entry, paths, maxMetadataProjectionBytes))).close();
    } else if (headerOnly && readHeader) {
      parser.write(decoder.decode(await readHeader(entry, end)));
      throw new Error('The XML header is missing an opening tag.');
    } else {
      for (let offset = 0; offset < end; offset += chunkSize) {
        const bytes = await read(entry, offset, Math.min(chunkSize, end - offset));
        parser.write(decoder.decode(bytes, { stream: true }));
      }
      if (end !== entry.sizeBytes) throw new Error(`Preview metadata exceeds the ${maxHeaderBytes} byte header limit.`);
      parser.write(decoder.decode()).close();
    }
  } catch (error) {
    if (error !== rootReadComplete) throw error;
  }
  let moduleAddressIssue: Metadata['moduleAddressIssue'];
  let tags: readonly ExplodedPreviewDeclaration[] = moduleTags;
  if (root === 'Module' && moduleTags.length) {
    const ports = (selected.get('Ports/Port') ?? []).filter(port => /^(?:true|1|yes)$/i.test(port.Upstream ?? '')
      && /^(?:ICP|Compact|Backplane)$/i.test(port.Type ?? ''));
    if (ports.length > 1) moduleAddressIssue = 'AMBIGUOUS_PREVIEW_MODULE_ADDRESS';
    else if (ports.length === 1) {
      const parent = selected.get('')?.[0]?.ParentModule;
      const address = ports[0].Address ?? '';
      if (!parent || !/^\d+$/.test(address) || !Number.isSafeInteger(Number(address))) moduleAddressIssue = 'INVALID_PREVIEW_MODULE_ADDRESS';
      else tags = moduleTags.map(item => {
        const name = `${parent}:${Number(address)}:${item.moduleTag!.suffix}`;
        return Object.freeze({ ...item, name, attributes: Object.freeze({ ...item.attributes, Name: name }) });
      });
    }
    if (moduleAddressIssue) tags = [];
  }
  const moduleHeader = root === 'Module' && paths.includes('Ports/Port/Bus') ? selected.get('')?.[0] : undefined;
  const unsigned = (value: string) => /^\d+$/.test(value) && Number.isSafeInteger(Number(value)) && Number(value) <= 65535;
  const portIds = modulePorts.filter(port => port['@_Id'] !== undefined).map(port => Number(port['@_Id']));
  const validTopology = new Set(portIds).size === portIds.length
    && (!moduleHeader?.ParentModPortId || unsigned(moduleHeader.ParentModPortId)) && modulePorts.every(port =>
    (port['@_Id'] === undefined ? port.Bus === undefined : unsigned(port['@_Id'])) && (port.Bus?.['@_Size'] === undefined || unsigned(port.Bus['@_Size']))
    && (!/^(?:ICP|.*BACKPLANE.*)$/i.test(port['@_Type']) || !port['@_Address'] || unsigned(port['@_Address'])));
  const moduleTopology = moduleHeader?.Name && validTopology ? normalizeModule({
    ...Object.fromEntries(Object.entries(moduleHeader).map(([key, value]) => [`@_${key}`, value])),
    Ports: { Port: modulePorts },
  } as unknown as L5XModule, 0) : undefined;
  if (moduleTopology) {
    moduleTopology.ports.forEach(Object.freeze);
    Object.freeze(moduleTopology.ports);
    Object.freeze(moduleTopology.connections);
    Object.freeze(moduleTopology);
  }
  return { get: path => selected.get(path), moduleTags: tags, unavailableDeclarations,
    ...(moduleTopology ? { moduleTopology } : {}), ...(!validTopology ? { moduleTopologyIssue: true as const } : {}), ...(moduleAddressIssue ? { moduleAddressIssue } : {}) };
}

const ownerDeclarations = {
  'Tags/Tag': 'tag',
  'Parameters/Parameter': 'parameter',
  'LocalTags/LocalTag': 'localTag',
} as const;
type OwnerDeclarationKind = typeof ownerDeclarations[keyof typeof ownerDeclarations];
const motionMetadataPaths = ['Data', 'Data/AxisParameters', 'Data/CoordinateSystemParameters', 'Data/MotionGroupParameters'];
const motionKind = (dataType?: string): NonNullable<ExplodedPreviewDeclaration['motion']>['kind'] | undefined =>
  dataType?.toUpperCase() === 'MOTION_GROUP' ? 'group' : dataType?.toUpperCase() === 'COORDINATE_SYSTEM' ? 'coordinateSystem'
    : /^AXIS_/i.test(dataType ?? '') ? 'axis' : undefined;
function withMotion(item: ExplodedPreviewDeclaration, metadata: Metadata | undefined): ExplodedPreviewDeclaration {
  const kind = item.scope === 'controller' && item.kind === 'tag' ? motionKind(item.dataType) : undefined;
  if (!kind) return item;
  const parameters = metadata?.get(kind === 'axis' ? 'Data/AxisParameters' : kind === 'coordinateSystem' ? 'Data/CoordinateSystemParameters' : 'Data/MotionGroupParameters') ?? [];
  const format = kind === 'axis' ? 'Axis' : kind === 'coordinateSystem' ? 'CoordinateSystem' : 'MotionGroup';
  const data = metadata?.get('Data')?.filter(item => item.Format === format) ?? [];
  const attribute = kind === 'coordinateSystem' ? 'MotionGroupInstance' : 'MotionGroup';
  const groupName = kind !== 'group' && data.length === 1 && parameters.length === 1 ? parameters[0][attribute] : undefined;
  const membership = groupName === undefined ? 'unavailable' : groupName.trim() ? 'named' : 'ungrouped';
  return Object.freeze({ ...item, motion: Object.freeze({ kind, membership, ...(membership === 'named' ? { groupName: groupName!.trim() } : {}) }) });
}
const moduleTagPaths = ['Communications/ConfigTag', 'Communications/Connections/Connection/InputTag', 'Communications/Connections/Connection/OutputTag'];
const moduleMetadataPaths = ['Ports/Port', 'Ports/Port/Bus', ...moduleTagPaths.flatMap(path => [path, ...['Structure', 'Array'].map(kind => `${path}/Data/${kind}`)])];

function declaration(
  attributes: Attributes, kind: ExplodedPreviewDeclaration['kind'], sourcePath: string,
  owner?: Pick<ExplodedPreviewOwner, 'kind' | 'sourcePath'>, inline?: true,
): ExplodedPreviewDeclaration | undefined {
  if (!attributes.Name) return undefined;
  return Object.freeze({
    kind, name: attributes.Name, scope: owner?.kind ?? 'controller', sourcePath, attributes,
    ...(attributes.DataType ? { dataType: attributes.DataType } : {}),
    ...(owner ? { ownerPath: owner.sourcePath } : {}), ...(inline ? { inline } : {}),
  });
}

/** Build Organizer metadata from bounded reads of one verified revision. The caller owns verification and Raw. */
export async function indexExplodedPreview(
  source: VerifiedExplodedPreviewSource, options?: IndexExplodedPreviewOptions,
): Promise<ExplodedPreviewIndex> {
  const operation = createPreviewOperation(options);
  const diagnostics: PreviewDiagnostic[] = [];
  const tasks: ExplodedPreviewTask[] = [];
  const programs: ExplodedPreviewOwner[] = [];
  const aois: ExplodedPreviewOwner[] = [];
  const declarations: ExplodedPreviewDeclaration[] = [];
  const propertyEntries: ExplodedPreviewPropertyEntry[] = [];
  const protectedDefinitions = new Map<string, Attributes>();
  let available = false;
  let controllerName: string | undefined, softwareRevision: string | undefined, processorType: string | undefined;
  const report = (code: string, path: string, message: string) => { diagnostics.push({ code, path, message }); };
  const finish = (): ExplodedPreviewIndex => {
    const scheduled = new Set(tasks.flatMap(task => task.scheduledPrograms.map(name => name.toUpperCase())));
    return Object.freeze({
      available, controllerName, softwareRevision, processorType, tasks: Object.freeze(tasks), programs: Object.freeze(programs), aois: Object.freeze(aois),
      unscheduledPrograms: Object.freeze(programs.filter(program => !scheduled.has(program.name.toUpperCase()))),
      declarations: Object.freeze(declarations), propertyEntries: Object.freeze(propertyEntries), diagnostics: Object.freeze(diagnostics.sort((left, right) =>
        compareProducerNames(left.path, right.path) || compareProducerNames(left.code, right.code)).map(issue => Object.freeze(issue))),
    });
  };

  const read: ReadRange = async ({ path, supplierPath }, offset, length) => {
    operation.chargeBytes(length, path);
    const bytes = await operation.wait(() => source.readBytes(supplierPath, { offset, length }), path);
    if (!(bytes instanceof Uint8Array) || bytes.byteLength !== length) throw new Error('The preview adapter returned an unexpected byte range.');
    return bytes;
  };
  const readXmlHeader = source.readXmlHeader?.bind(source);
  const readHeader: ReadHeader | undefined = readXmlHeader && (async ({ path, supplierPath }, limit) => {
    const bytes = await operation.wait(() => readXmlHeader(supplierPath, limit), path);
    if (!(bytes instanceof Uint8Array) || bytes.byteLength === 0 || bytes.byteLength > limit) {
      throw new Error('The preview adapter returned an invalid XML header length.');
    }
    operation.chargeBytes(bytes.byteLength, path);
    return bytes;
  });
  const readXmlMetadata = source.readXmlMetadata?.bind(source);
  const readProjection: ReadMetadataProjection | undefined = readXmlMetadata && (async ({ path, supplierPath }, selectedPaths, maxBytes) => {
    const bytes = await operation.wait(() => readXmlMetadata(supplierPath, selectedPaths, maxBytes), path);
    if (!(bytes instanceof Uint8Array) || bytes.byteLength === 0 || bytes.byteLength > maxBytes) {
      throw new Error('The preview adapter returned an invalid XML metadata length.');
    }
    operation.chargeBytes(bytes.byteLength, path);
    return bytes;
  });
  const metadata = async (entry: LayoutFile, root: string, paths: readonly string[] = [], stopAt = paths.length === 0 ? '' : undefined) => {
    try {
      const result = await readMetadata(read, readHeader, readProjection, operation, entry, root, paths, stopAt);
      if (result.unavailableDeclarations) report('UNAVAILABLE_PREVIEW_DECLARATION_SCOPE', entry.path,
        'The owner contains unsupported declaration metadata. Its declaration scope cannot establish missing names.');
      return result;
    } catch (error) {
      if (error instanceof PreviewOperationError) throw error;
      if (error instanceof ProtectedDefinitionError) protectedDefinitions.set(entry.path, error.attributes);
      report('INVALID_PREVIEW_METADATA', entry.path, error instanceof Error ? error.message : 'The preview metadata could not be read.');
      return undefined;
    }
  };
  // One budget and bounded worker pool per revision. Promise.allSettled drains
  // started workers before the result is frozen if cancellation stops a read.
  const scan = async <Entry, Value>(entries: readonly Entry[], inspect: (entry: Entry) => Promise<Value>): Promise<Value[]> => {
    const results: Value[] = new Array(entries.length);
    let next = 0;
    const workers = await Promise.allSettled(Array.from({ length: Math.min(operation.readConcurrency, entries.length) }, async () => {
      while (next < entries.length) {
        operation.check();
        const index = next++;
        results[index] = await inspect(entries[index]);
      }
    }));
    const failure = workers.find(worker => worker.status === 'rejected');
    if (failure?.status === 'rejected') throw failure.reason;
    return results;
  };

  try {
    const inventory = previewInventory(source.entries, operation);
    diagnostics.push(...inventory.diagnostics);
    if (inventory.diagnostics.length) return finish();
    const unsupported: PreviewDiagnostic[] = [];
    const files = [...inventory.files.values()].flatMap(entry => {
      if (!Number.isSafeInteger(entry.sizeBytes) || entry.sizeBytes < 0) {
        report('INVALID_PREVIEW_SIZE', entry.path, 'A verified preview file requires a nonnegative byte size.');
        return [];
      }
      const route = classifyPath(entry.path);
      // An unsupported file stays available as Raw and cannot hide the rest of the project.
      if (route.diagnostic) { unsupported.push(route.diagnostic); return []; }
      return [{ ...route.entry, sizeBytes: entry.sizeBytes, supplierPath: entry.supplierPath }];
    });

    if (diagnostics.length) return finish();
    diagnostics.push(...unsupported);
    const config = files.find(entry => entry.role === 'options');
    if (!config) {
      report('MISSING_PREVIEW_OPTIONS', optionsPath, 'The v2 layout requires export-options.yaml.');
      return finish();
    }
    if (config.sizeBytes > maxHeaderBytes) {
      report('INVALID_PREVIEW_METADATA', config.path, `Preview options exceed the ${maxHeaderBytes} byte limit.`);
      return finish();
    }
    let optionsBytes: Uint8Array | undefined;
    try { optionsBytes = await read(config, 0, config.sizeBytes); }
    catch (error) { if (error instanceof PreviewOperationError) throw error; }
    if (!readPreviewV2Options(optionsBytes, operation, config.path, diagnostics)) return finish();

    const skeleton = files.find(entry => entry.role === 'skeleton');
    if (!skeleton) {
      report('MISSING_PREVIEW_SKELETON', 'RSLogix5000Content/RSLogix5000Content.xml', 'The v2 layout requires a controller skeleton.');
      return finish();
    }
    const project = await metadata(skeleton, 'RSLogix5000Content', ['Controller'], 'Controller');
    if (!project) return finish();
    const controller = project.get('Controller')?.[0];
    if (!controller) {
      report('MISSING_PREVIEW_CONTROLLER', skeleton.path, 'The preview skeleton is missing the controller metadata.');
      return finish();
    }
    const attributes = project.get('')?.[0];
    controllerName = controller.Name || attributes?.TargetName;
    softwareRevision = attributes?.SoftwareRevision;
    processorType = controller.ProcessorType;
    propertyEntries.push(Object.freeze({ kind: 'controller', name: controllerName || 'Controller', sourcePath: skeleton.path, attributes: controller }));

    const metadataFiles = files.filter(entry => entry.role === 'descriptor'
      || entry.role === 'routine' || entry.collection === 'Tasks' || entry.collection === 'Tags' || entry.collection === 'DataTypes' || entry.collection === 'Modules');
    const parsed = await scan(metadataFiles, async entry => {
      if (entry.role === 'descriptor') return metadata(entry, entry.owner?.kind === 'program' ? 'Program' : 'AddOnInstructionDefinition', Object.keys(ownerDeclarations));
      if (entry.role === 'routine') return metadata(entry, 'Routine');
      if (entry.collection === 'Tasks') return metadata(entry, 'Task', ['ScheduledPrograms/ScheduledProgram']);
      if (entry.collection === 'Modules') return metadata(entry, 'Module', moduleMetadataPaths);
      const header = await metadata(entry, entry.collection === 'Tags' ? 'Tag' : 'DataType');
      if (entry.collection === 'Tags' && !entry.owner && motionKind(header?.get('')?.[0]?.DataType)) {
        return await metadata(entry, 'Tag', motionMetadataPaths) ?? header;
      }
      return header;
    });
    const byPath = new Map(metadataFiles.map((entry, index) => [entry.path, parsed[index]]));
    const unavailableIdentities = new Set<string>();
    const reportUnavailableIdentity = (path: string) => {
      if (unavailableIdentities.has(path)) return;
      unavailableIdentities.add(path);
      report('UNAVAILABLE_PREVIEW_ENTITY_IDENTITY', path, 'The preview metadata does not establish a logical entity name. Inspect its original file.');
    };
    const rootAttributes = (entry: LayoutFile) => {
      const attributes = byPath.get(entry.path)?.get('')?.[0];
      if (attributes && !attributes.Name && entry.role !== 'descriptor') reportUnavailableIdentity(entry.path);
      return attributes;
    };
    const ownerGroups = new Map<string, LayoutFile[]>();
    for (const entry of files) {
      operation.check(entry.path);
      const attributes = rootAttributes(entry);
      if (entry.owner) {
        const group = ownerGroups.get(entry.owner.directory) ?? [];
        group.push(entry);
        ownerGroups.set(entry.owner.directory, group);
      } else if (entry.collection === 'Tasks') {
        propertyEntries.push(Object.freeze({ kind: 'task', name: attributes?.Name || stem(entry.path), sourcePath: entry.path, attributes: attributes ?? Object.freeze({}) }));
        const schedules = byPath.get(entry.path)?.get('ScheduledPrograms/ScheduledProgram') ?? [];
        if (schedules.some(row => !row.Name)) report('UNAVAILABLE_PREVIEW_TASK_CONTEXT', entry.path, 'A scheduled program has no available exported name. Task assignment metadata cannot establish unique ownership.');
        if (attributes?.Name) tasks.push(Object.freeze({ name: attributes.Name, sourcePath: entry.path,
          scheduledPrograms: Object.freeze(schedules.map(row => row.Name).filter(Boolean)) }));
      } else if ((entry.collection === 'Tags' || entry.collection === 'DataTypes') && attributes) {
        const item = declaration(attributes, entry.collection === 'Tags' ? 'tag' : 'dataType', entry.path);
        if (item) declarations.push(withMotion(item, byPath.get(entry.path)));
      } else if (entry.collection === 'Modules') {
        const module = byPath.get(entry.path);
        if (module?.moduleTopologyIssue) report('UNAVAILABLE_PREVIEW_MODULE_TOPOLOGY', entry.path, 'The module topology contains unsupported or ambiguous numeric metadata. Inspect its captured original.');
        const moduleTopology = module?.moduleTopology && Object.freeze({ ...module.moduleTopology, id: propertyEntries.filter(entry => entry.kind === 'module').length });
        propertyEntries.push(Object.freeze({ kind: 'module', name: attributes?.Name || stem(entry.path), sourcePath: entry.path, attributes: attributes ?? Object.freeze({}),
          ...(moduleTopology ? { moduleTopology } : {}) }));
        if (module?.moduleAddressIssue) report(module.moduleAddressIssue, entry.path, 'The module requires one unambiguous upstream chassis address to resolve its I/O tags.');
        declarations.push(...(module?.moduleTags ?? []));
      }
    }
    for (const [directory, entries] of ownerGroups) {
      operation.check(directory);
      const kind = entries[0].owner!.kind;
      const descriptors = entries.filter(entry => entry.role === 'descriptor');
      const exact = descriptors.find(entry => compareProducerNames(stem(entry.path), directory.slice(directory.lastIndexOf('/') + 1)) === 0);
      const descriptor = exact ?? (descriptors.length === 1 ? descriptors[0] : undefined);
      if (!descriptor) {
        report('MISSING_PREVIEW_OWNER_DESCRIPTOR', directory, 'The owner directory requires an unambiguous XML descriptor.');
        continue;
      }
      const attributes = rootAttributes(descriptor);
      const nameAvailable = !!attributes?.Name;
      const owner = { kind, name: attributes?.Name || stem(descriptor.path), nameAvailable, sourcePath: descriptor.path };
      if (!nameAvailable) report('UNAVAILABLE_PREVIEW_OWNER_IDENTITY', descriptor.path, 'The owner requires a declared logical name. Its physical filename is only a navigation label.');
      const protectedAttributes = protectedDefinitions.get(owner.sourcePath);
      propertyEntries.push(Object.freeze({ kind: owner.kind, name: owner.name, sourcePath: owner.sourcePath, attributes: attributes ?? Object.freeze({}),
        ...(protectedAttributes ? { protectedAttributes } : {}) }));
      const routines = entries.filter(entry => entry.role === 'routine').map(entry => {
        const attributes = rootAttributes(entry);
        const type = routineTypes.has(attributes?.Type ?? '') ? attributes!.Type as NormalizedRoutineType : 'Typeless';
        return { id: entry.path, name: attributes?.Name || stem(entry.path), type, sourcePath: entry.path, attributes };
      });
      type StructuredTextSource = NonNullable<ExplodedPreviewRoutineEntry['structuredTextSources']>[number];
      type SidecarMatch = { routine: (typeof routines)[number]; variant: string | undefined };
      const sourcesByRoutine = new Map<string, StructuredTextSource[]>();
      const sidecars = entries.filter(entry => entry.role === 'structured-text')
        .sort((left, right) => compareProducerNames(left.path, right.path));
      for (const sidecar of sidecars) {
        operation.check(sidecar.path);
        const name = sidecar.path.slice(sidecar.path.lastIndexOf('/') + 1, -3);
        const parts = name.split('.');
        const variant = parts.length > 1 ? parts[1] : undefined;
        const semantic = routines.filter(routine => routine.type === 'ST' && compareProducerNames(routine.name, parts[0]) === 0);
        const matching = semantic.length ? semantic.map(routine => ({ routine, variant })) : routines.flatMap<SidecarMatch>(routine => {
          if (routine.type !== 'ST') return [];
          const physicalName = stem(routine.sourcePath);
          if (compareProducerNames(name, physicalName) === 0) return [{ routine, variant: undefined }];
          if (name[physicalName.length] === '.' && compareProducerNames(name.slice(0, physicalName.length), physicalName) === 0) {
            return [{ routine, variant: name.slice(physicalName.length + 1).split('.')[0] }];
          }
          return [];
        });
        if (matching.length !== 1) {
          report(matching.length ? 'AMBIGUOUS_PREVIEW_ST_ROUTINE' : 'MISSING_PREVIEW_ST_ROUTINE', sidecar.path,
            'A structured-text sidecar requires one routine descriptor in its physical owner directory.');
          continue;
        }
        const match = matching[0];
        const sources = sourcesByRoutine.get(match.routine.id) ?? [];
        if (sources.some(source => source.onlineEditType === match.variant)) {
          report('AMBIGUOUS_PREVIEW_ST_SIDECAR', sidecar.path, 'Multiple sidecar filenames select the same routine and edit variant.');
          continue;
        }
        sources.push(Object.freeze({ path: sidecar.path, ...(match.variant === undefined ? {} : { onlineEditType: match.variant }) }));
        sourcesByRoutine.set(match.routine.id, sources);
      }
      const routineEntries = routines.map(routine => {
        const sources = sourcesByRoutine.get(routine.id);
        return Object.freeze({ ...routine,
          ...(sources ? { structuredTextSources: Object.freeze(sources) } : {}),
          ...(sources?.length === 1 ? { structuredTextPath: sources[0].path } : {}),
        });
      });
      const ownerMetadata = byPath.get(descriptor.path);
      let unavailableDeclarationIdentities: Set<OwnerDeclarationKind> | undefined;
      for (const [path, kind] of Object.entries(ownerDeclarations)) {
        for (const attributes of ownerMetadata?.get(path) ?? []) {
          const item = declaration(attributes, kind, descriptor.path, owner, true);
          if (item) declarations.push(item);
          else {
            (unavailableDeclarationIdentities ??= new Set()).add(kind);
            reportUnavailableIdentity(descriptor.path);
          }
        }
      }
      for (const entry of entries) {
        const attributes = rootAttributes(entry);
        if (entry.collection === 'Tags' && attributes) {
          const item = declaration(attributes, 'tag', entry.path, owner);
          if (item) declarations.push(item);
        }
      }
      const declarationCollections = ownerMetadata && !ownerMetadata.unavailableDeclarations
        ? Object.freeze((['tag', 'parameter', 'localTag'] as const).filter(kind =>
          (ownerMetadata.get(kind === 'tag' ? 'Tags' : kind === 'parameter' ? 'Parameters' : 'LocalTags')?.length ?? 0) > 0))
        : undefined;
      (kind === 'program' ? programs : aois).push(Object.freeze({ ...owner, routines: Object.freeze(routineEntries), declarationCollections,
        ...(unavailableDeclarationIdentities ? { unavailableDeclarationIdentities: Object.freeze([...unavailableDeclarationIdentities]) } : {}),
      }));
    }
    for (const owners of [programs, aois]) {
      const ordered = owners.map((owner, index) => ({ owner, index })).filter(item => item.owner.nameAvailable)
        .sort((left, right) => compareProducerNames(left.owner.name, right.owner.name));
      const ambiguous = new Set<number>();
      for (let index = 1; index < ordered.length; index++) {
        if (compareProducerNames(ordered[index - 1].owner.name, ordered[index].owner.name) === 0) {
          ambiguous.add(ordered[index - 1].index);
          ambiguous.add(ordered[index].index);
        }
      }
      for (const index of ambiguous) {
        const owner = owners[index];
        owners[index] = Object.freeze({ ...owner, nameAvailable: false });
        report('UNAVAILABLE_PREVIEW_OWNER_IDENTITY', owner.sourcePath, 'The declared owner name is ambiguous in this owner kind. Inspect its original file.');
      }
    }
    const moduleNames = new Map<string, ExplodedPreviewDeclaration[]>();
    for (const item of declarations.filter(item => item.moduleTag)) {
      const key = item.name.toUpperCase();
      moduleNames.set(key, [...(moduleNames.get(key) ?? []), item]);
    }
    for (const group of moduleNames.values()) if (group.length > 1) {
      report('AMBIGUOUS_PREVIEW_MODULE_TAG', group[0].sourcePath, `The module tag ${group[0].name} has more than one declaration.`);
    }
    available = true;
    return finish();
  } catch (error) {
    if (!(error instanceof PreviewOperationError)) throw error;
    report(error.issue.code ?? 'PREVIEW_OPERATION_FAILED', error.issue.location?.path ?? '', error.issue.message);
    return finish();
  } finally {
    operation.dispose();
  }
}
