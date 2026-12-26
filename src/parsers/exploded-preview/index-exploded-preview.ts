import { parseXml, XmlError, type XmlElement } from '../../xml/parse-xml';
import type { NormalizedModule, NormalizedRoutineType } from '../../types';
import { browserTurns } from '../../browser-turn';
import { isBusPort } from '../../module-hierarchy';
import { normalizeModule } from '../l5x/modules';
import type { L5XModule, L5XPort } from '../l5x/l5x-types';
import { previewInventory, type PreviewDiagnostic, type PreviewSourceEntry } from './inventory';
import { createPreviewOperation, PreviewOperationError, type PreviewOperationOptions } from './operation';
import { classifyPath, optionsPath, readPreviewV2Options, type PreviewLayoutEntry } from './v2/layout';
import { trimSpaces } from '../l5x/read-xml';
import { compareProducerNames } from './producer-names';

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
type LayoutFile = PreviewLayoutEntry & { readonly sizeBytes: number; readonly supplierPath: string };

const maxHeaderBytes = 16 * 1024;
const headerChunkBytes = 256;
const maxMetadataProjectionBytes = 256 * 1024;
const routineTypes = new Set<string>(['RLL', 'ST', 'FBD', 'SFC', 'Typeless', 'External', 'Encrypted']);
const stem = (path: string) => path.slice(path.lastIndexOf('/') + 1, path.lastIndexOf('.'));

/** The attributes without a namespace, as the loaders compare them. */
const attributesOf = (element: XmlElement): Attributes => Object.freeze(Object.fromEntries(Object.entries(element.attributes)
  .filter(([name]) => name !== 'xmlns' && !name.includes(':')).map(([name, value]) => [name, trimSpaces(value)])));
const childElements = (element: XmlElement) => element.children.filter((child): child is XmlElement => 'name' in child);
/** The elements without a namespace at a path below `element`. */
const elementsAt = (element: XmlElement, path: string): XmlElement[] => path.split('/').reduce((parents, name) =>
  parents.flatMap(parent => childElements(parent).filter(child => child.name === name && !child.uri)), [element]);
const attributesAt = (element: XmlElement | undefined, path: string): Attributes[] => element ? elementsAt(element, path).map(attributesOf) : [];

class ProtectedDefinitionError extends Error {
  constructor(root: string, readonly attributes: Attributes) { super(`Expected an unqualified ${root} XML element.`); }
}

/** The children that the index understands, by element name. The content below null is not examined. */
type Shape = ReadonlyMap<string, Shape | null>;
const shape = (children: Record<string, Shape | null>): Shape => new Map(Object.entries(children));
const taskShape = shape({ ScheduledPrograms: shape({ ScheduledProgram: shape({}) }) });
const moduleShape = shape({ Ports: shape({ Port: shape({ Bus: shape({}) }) }) });
const ownerShape = shape({ Tags: shape({ Tag: null }), Parameters: shape({ Parameter: null }), LocalTags: shape({ LocalTag: null }) });
const protectedElements = new Set(['EncodedData', 'EncryptedData', 'ExternalContent']);

/** Whether the index can read all content on the paths of a shape. The root can also hold other elements. */
function matchesShape(element: XmlElement, expected: Shape, isRoot = true): boolean {
  return element.children.every(child => {
    if ('text' in child) return !/[^ \t\r\n]/.test(child.text);
    const name = child.name.slice(child.name.indexOf(':') + 1);
    const inner = expected.get(name);
    if (inner === undefined) return isRoot && !protectedElements.has(name);
    return !child.uri && (inner === null || matchesShape(child, inner, false));
  });
}

/** Name, type and connection of every I/O tag of a module, in the order of the file. */
function readModuleTags(module: XmlElement, sourcePath: string): ExplodedPreviewDeclaration[] {
  const moduleName = attributesOf(module).Name;
  if (!moduleName) return [];
  const read = (element: XmlElement, direction: 'I' | 'O' | 'C', connection?: Attributes) => {
    const attributes = attributesOf(element);
    const suffix = attributes.Suffix ?? connection?.[direction === 'I' ? 'InputTagSuffix' : 'OutputTagSuffix'] ?? direction;
    const types = new Set(childElements(element).filter(data => attributesOf(data).Format === 'Decorated').flatMap(childElements)
      .filter(value => value.name === 'Structure' || value.name === 'Array').map(value => attributesOf(value).DataType).filter(Boolean));
    const dataType = attributes.DataType ?? (types.size === 1 ? [...types][0] : undefined);
    const item = declaration({ ...attributes, Name: `${moduleName}:${suffix}`, ...(dataType ? { DataType: dataType } : {}) }, 'tag', sourcePath, undefined, true);
    return item ? [Object.freeze({ ...item, moduleTag: Object.freeze({ moduleName, direction, suffix, ...(connection?.Name ? { connectionName: connection.Name } : {}) }) })] : [];
  };
  return [...elementsAt(module, 'Communications/ConfigTag').flatMap(element => read(element, 'C')),
    ...elementsAt(module, 'Communications/Connections/Connection').flatMap(connection => childElements(connection).filter(child => !child.uri)
      .flatMap(child => child.name === 'InputTag' ? read(child, 'I', attributesOf(connection))
        : child.name === 'OutputTag' ? read(child, 'O', attributesOf(connection)) : []))];
}

/** Name the I/O tags of a module in a chassis by its slot, as the controller does. */
function addressModuleTags(module: NormalizedModule, tags: readonly ExplodedPreviewDeclaration[]):
  { tags: readonly ExplodedPreviewDeclaration[]; issue?: string } {
  const ports = module.ports.filter(port => port.upstream && isBusPort(port));
  if (!tags.length || !ports.length) return { tags };
  if (ports.length > 1) return { tags: [], issue: 'AMBIGUOUS_PREVIEW_MODULE_ADDRESS' };
  const parent = module.parentModuleName, address = ports[0].address ?? '';
  if (!parent || !/^\d+$/.test(address) || !Number.isSafeInteger(Number(address))) return { tags: [], issue: 'INVALID_PREVIEW_MODULE_ADDRESS' };
  return { tags: tags.map(item => {
    const name = `${parent}:${Number(address)}:${item.moduleTag!.suffix}`;
    return Object.freeze({ ...item, name, attributes: Object.freeze({ ...item.attributes, Name: name }) });
  }) };
}

const isUnsigned = (value: string) => /^\d+$/.test(value) && Number(value) <= 65535;
const prefixed = (attributes: Attributes) => Object.fromEntries(Object.entries(attributes).map(([name, value]) => [`@_${name}`, value]));

/** The place of a module in the hierarchy. The hierarchy cannot use it when its numbers are not valid. */
function readModuleTopology(module: XmlElement, id: number): { topology: NormalizedModule; isValid: boolean } {
  const header = attributesOf(module);
  const ports = elementsAt(module, 'Ports/Port').map(port => {
    const bus = elementsAt(port, 'Bus')[0];
    return { ...prefixed(attributesOf(port)), ...(bus ? { Bus: prefixed(attributesOf(bus)) } : {}) } as unknown as L5XPort;
  });
  const topology = normalizeModule({ ...prefixed(header), Ports: { Port: ports } } as unknown as L5XModule, id);
  topology.ports.forEach(Object.freeze);
  Object.freeze(topology.ports);
  Object.freeze(topology.connections);
  const ids = ports.filter(port => port['@_Id'] !== undefined).map(port => Number(port['@_Id']));
  const isValid = new Set(ids).size === ids.length && (!header.ParentModPortId || isUnsigned(header.ParentModPortId))
    && ports.every(port => (port['@_Id'] === undefined ? port.Bus === undefined : isUnsigned(port['@_Id']))
      && (port.Bus?.['@_Size'] === undefined || isUnsigned(port.Bus['@_Size'])))
    && topology.ports.every(port => !isBusPort(port) || !port.address || isUnsigned(port.address));
  return { topology: Object.freeze(topology), isValid };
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
function withMotion(item: ExplodedPreviewDeclaration, tag: XmlElement | undefined): ExplodedPreviewDeclaration {
  const kind = item.scope === 'controller' && item.kind === 'tag' ? motionKind(item.dataType) : undefined;
  if (!kind) return item;
  const parameters = attributesAt(tag, kind === 'axis' ? 'Data/AxisParameters' : kind === 'coordinateSystem' ? 'Data/CoordinateSystemParameters' : 'Data/MotionGroupParameters');
  const format = kind === 'axis' ? 'Axis' : kind === 'coordinateSystem' ? 'CoordinateSystem' : 'MotionGroup';
  const data = attributesAt(tag, 'Data').filter(item => item.Format === format);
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

  const readRange = async ({ path, supplierPath }: LayoutFile, offset: number, length: number): Promise<Uint8Array> => {
    operation.chargeBytes(length, path);
    const bytes = await operation.wait(() => source.readBytes(supplierPath, { offset, length }), path);
    if (!(bytes instanceof Uint8Array) || bytes.byteLength !== length) throw new Error('The preview adapter returned an unexpected byte range.');
    return bytes;
  };
  const readProjection = async ({ path }: LayoutFile, maxBytes: number, project: () => Promise<Uint8Array>): Promise<Uint8Array> => {
    const bytes = await operation.wait(project, path);
    if (!(bytes instanceof Uint8Array) || !bytes.byteLength || bytes.byteLength > maxBytes) throw new Error('The preview adapter returned an invalid XML length.');
    operation.chargeBytes(bytes.byteLength, path);
    return bytes;
  };
  const utf8 = () => new TextDecoder('utf-8', { fatal: true });
  const parse = (text: string, { path }: LayoutFile, endAt?: Parameters<typeof parseXml>[3]): XmlElement => {
    const { root, encoding, nodes } = parseXml(text, {
      maxNodes: operation.limits.maxXmlNodes - operation.usage.xmlNodes, maxDepth: operation.limits.maxXmlDepth,
    }, () => operation.check(path), endAt);
    if (encoding && !/^utf-8$/i.test(encoding)) throw new Error('Preview metadata requires UTF-8 XML 1.0.');
    operation.chargeNodes(nodes, path);
    return root;
  };
  /** Read a file only up to the opening tag of its root, or of the child `endAt` of the root. */
  const readHeader = async (entry: LayoutFile, root: string, endAt?: string): Promise<XmlElement> => {
    const limit = Math.min(entry.sizeBytes, maxHeaderBytes);
    const isEnd = (element: XmlElement, depth: number) => depth === 0 ? !endAt || element.name !== root : depth === 1 && element.name === endAt && !element.uri;
    if (!endAt && source.readXmlHeader) {
      return parse(utf8().decode(await readProjection(entry, limit, () => source.readXmlHeader!(entry.supplierPath, limit))), entry, isEnd);
    }
    const decoder = utf8();
    let text = '';
    for (let offset = 0; ; offset += headerChunkBytes) {
      text += decoder.decode(await readRange(entry, offset, Math.min(headerChunkBytes, limit - offset)), { stream: true });
      try { return parse(text, entry, isEnd); }
      catch (error) {
        // The text can end inside a tag.
        if (offset + headerChunkBytes >= limit || !(error instanceof XmlError) || error.code !== 'INVALID') throw error;
      }
    }
  };
  const readTree = async (entry: LayoutFile, paths: readonly string[]): Promise<XmlElement> => parse(utf8().decode(source.readXmlMetadata
    ? await readProjection(entry, maxMetadataProjectionBytes, () => source.readXmlMetadata!(entry.supplierPath, paths, maxMetadataProjectionBytes))
    : await readRange(entry, 0, entry.sizeBytes)), entry);
  /** The root element of a file. Without paths, only its opening tag is read. */
  const metadata = async (entry: LayoutFile, root: string, paths?: readonly string[]): Promise<XmlElement | undefined> => {
    try {
      const element = paths ? await readTree(entry, paths) : await readHeader(entry, root, root === 'RSLogix5000Content' ? 'Controller' : undefined);
      if (element.name === 'EncodedData' && !element.uri) throw new ProtectedDefinitionError(root, attributesOf(element));
      if (element.name !== root || element.uri) throw new Error(`Expected an unqualified ${root} XML element.`);
      if (root === 'Task' && !matchesShape(element, taskShape)) throw new Error('Task schedule metadata contains unsupported content.');
      if (root === 'Module' && (!matchesShape(element, moduleShape) || elementsAt(element, 'Ports').length > 1
        || elementsAt(element, 'Ports/Port').some(port => elementsAt(port, 'Bus').length > 1))) throw new Error('Module topology metadata contains unsupported content.');
      return element;
    } catch (error) {
      if (error instanceof PreviewOperationError) throw error;
      if (error instanceof XmlError) operation.chargeNodes(error.nodes + (error.code === 'NODES' ? 1 : 0), entry.path);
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
    const browserTurn = browserTurns();
    const workers = await Promise.allSettled(Array.from({ length: Math.min(operation.readConcurrency, entries.length) }, async () => {
      // Each worker takes its entry before it waits, so no two workers can take the last one.
      for (let index = next++; index < entries.length; index = next++) {
        await browserTurn();
        operation.check();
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
    try { optionsBytes = await readRange(config, 0, config.sizeBytes); }
    catch (error) { if (error instanceof PreviewOperationError) throw error; }
    if (!readPreviewV2Options(optionsBytes, operation, config.path, diagnostics)) return finish();

    const skeleton = files.find(entry => entry.role === 'skeleton');
    if (!skeleton) {
      report('MISSING_PREVIEW_SKELETON', 'RSLogix5000Content/RSLogix5000Content.xml', 'The v2 layout requires a controller skeleton.');
      return finish();
    }
    const project = await metadata(skeleton, 'RSLogix5000Content');
    if (!project) return finish();
    const [controller] = attributesAt(project, 'Controller');
    if (!controller) {
      report('MISSING_PREVIEW_CONTROLLER', skeleton.path, 'The preview skeleton is missing the controller metadata.');
      return finish();
    }
    const attributes = attributesOf(project);
    controllerName = controller.Name || attributes.TargetName;
    softwareRevision = attributes.SoftwareRevision;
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
      if (entry.collection === 'Tags' && !entry.owner && motionKind(header && attributesOf(header).DataType)) {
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
      const element = byPath.get(entry.path);
      const attributes = element && attributesOf(element);
      if (attributes && !attributes.Name && entry.role !== 'descriptor') reportUnavailableIdentity(entry.path);
      return attributes;
    };
    const ownerGroups = new Map<string, LayoutFile[]>();
    let moduleCount = 0;
    for (const entry of files) {
      operation.check(entry.path);
      const attributes = rootAttributes(entry);
      if (entry.owner) {
        const group = ownerGroups.get(entry.owner.directory) ?? [];
        group.push(entry);
        ownerGroups.set(entry.owner.directory, group);
      } else if (entry.collection === 'Tasks') {
        propertyEntries.push(Object.freeze({ kind: 'task', name: attributes?.Name || stem(entry.path), sourcePath: entry.path, attributes: attributes ?? Object.freeze({}) }));
        const schedules = attributesAt(byPath.get(entry.path), 'ScheduledPrograms/ScheduledProgram');
        if (schedules.some(row => !row.Name)) report('UNAVAILABLE_PREVIEW_TASK_CONTEXT', entry.path, 'A scheduled program has no available exported name. Task assignment metadata cannot establish unique ownership.');
        if (attributes?.Name) tasks.push(Object.freeze({ name: attributes.Name, sourcePath: entry.path,
          scheduledPrograms: Object.freeze(schedules.map(row => row.Name).filter(Boolean)) }));
      } else if ((entry.collection === 'Tags' || entry.collection === 'DataTypes') && attributes) {
        const item = declaration(attributes, entry.collection === 'Tags' ? 'tag' : 'dataType', entry.path);
        if (item) declarations.push(withMotion(item, byPath.get(entry.path)));
      } else if (entry.collection === 'Modules') {
        const module = byPath.get(entry.path);
        const place = module && readModuleTopology(module, moduleCount);
        moduleCount++;
        if (place && !place.isValid) report('UNAVAILABLE_PREVIEW_MODULE_TOPOLOGY', entry.path, 'The module topology contains unsupported or ambiguous numeric metadata. Inspect its captured original.');
        propertyEntries.push(Object.freeze({ kind: 'module', name: attributes?.Name || stem(entry.path), sourcePath: entry.path, attributes: attributes ?? Object.freeze({}),
          ...(place?.isValid && place.topology.name ? { moduleTopology: place.topology } : {}) }));
        if (!module || !place) continue;
        const { tags, issue } = addressModuleTags(place.topology, readModuleTags(module, entry.path));
        if (issue) report(issue, entry.path, 'The module requires one unambiguous upstream chassis address to resolve its I/O tags.');
        declarations.push(...tags);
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
      const ownerElement = byPath.get(descriptor.path);
      const isReadable = !!ownerElement && matchesShape(ownerElement, ownerShape);
      if (ownerElement && !isReadable) report('UNAVAILABLE_PREVIEW_DECLARATION_SCOPE', descriptor.path,
        'The owner contains unsupported declaration metadata. Its declaration scope cannot establish missing names.');
      let unavailableDeclarationIdentities: Set<OwnerDeclarationKind> | undefined;
      for (const [path, kind] of Object.entries(ownerDeclarations)) {
        for (const attributes of attributesAt(ownerElement, path)) {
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
      const declarationCollections = isReadable
        ? Object.freeze((['tag', 'parameter', 'localTag'] as const).filter(kind =>
          elementsAt(ownerElement, kind === 'tag' ? 'Tags' : kind === 'parameter' ? 'Parameters' : 'LocalTags').length))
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
