import { SaxesParser } from 'saxes';
import type { NormalizedRoutineType } from '../../types';
import { indexPreviewEntries, type PreviewDiagnostic, type PreviewSourceEntry } from './inventory';
import { createPreviewOperation, PreviewOperationError, type PreviewOperation, type PreviewOperationOptions } from './operation';
import { classifyPath, optionsPath, readPreviewV2Options, type PreviewLayoutEntry } from './v2/layout';
import { groupedAttribute } from './v2/shared/read-root-attributes';
import { compareProducerNames } from './v2/shared/read-xml-collection';

/** A byte range relative to the beginning of an original preview file. */
export interface ExplodedPreviewByteRange {
  readonly offset: number;
  readonly length: number;
}

/** Adapter over one immutable, already verified v2 preview revision. */
export interface VerifiedExplodedPreviewSource {
  readonly entries: readonly PreviewSourceEntry[];
  /** Return exactly the requested bytes from this revision, or reject the read. */
  readBytes(path: string, range: ExplodedPreviewByteRange): Promise<Uint8Array>;
  /** Optionally return the exact UTF-8 XML prefix through the first opening tag, at most maxBytes. */
  readXmlHeader?(path: string, maxBytes: number): Promise<Uint8Array>;
  /**
   * Optionally return at most maxBytes of UTF-8 XML containing the root,
   * selected paths and their ancestors, with attributes and no text.
   */
  readXmlMetadata?(path: string, selectedPaths: readonly string[], maxBytes: number): Promise<Uint8Array>;
}

export interface ExplodedPreviewRoutineEntry {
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
  readonly sourcePath: string;
  readonly routines: readonly ExplodedPreviewRoutineEntry[];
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
  readonly diagnostics: readonly PreviewDiagnostic[];
}

export type IndexExplodedPreviewOptions = PreviewOperationOptions;

type Attributes = Readonly<Record<string, string>>;
type Metadata = ReadonlyMap<string, readonly Attributes[]>;
type LayoutFile = PreviewLayoutEntry & { readonly sizeBytes: number; readonly supplierPath: string };
type ReadRange = (entry: LayoutFile, offset: number, length: number) => Promise<Uint8Array>;
type ReadHeader = (entry: LayoutFile, maxBytes: number) => Promise<Uint8Array>;
type ReadMetadataProjection = (entry: LayoutFile, selectedPaths: readonly string[], maxBytes: number) => Promise<Uint8Array>;

const maxHeaderBytes = 16 * 1024;
const maxMetadataProjectionBytes = 256 * 1024;
const routineTypes = new Set<string>(['RLL', 'ST', 'FBD', 'SFC', 'Typeless', 'External', 'Encrypted']);
const stem = (path: string) => path.slice(path.lastIndexOf('/') + 1, path.lastIndexOf('.'));
const rootReadComplete = Symbol('root read complete');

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
  parser.on('doctype', () => { throw new Error('XML document type declarations are unsupported.'); });
  parser.on('xmldecl', ({ version, encoding }) => {
    if (version !== '1.0' || (encoding && !/^utf-8$/i.test(encoding))) {
      throw new Error('Preview metadata requires UTF-8 XML 1.0.');
    }
  });
  parser.on('opentag', tag => {
    operation.chargeNodes(1, entry.path);
    if (stack.length >= operation.limits.maxXmlDepth) throw new Error('Preview metadata exceeds the XML depth limit.');
    if (stack.length === 0 && tag.local !== root) throw new Error(`Expected a ${root} XML element.`);
    stack.push(tag.uri ? `{${tag.uri}}${tag.local}` : tag.local);
    const path = stack.slice(1).join('/');
    const matches = selected.get(path);
    if (matches) {
      const attributes = Object.fromEntries(Object.values(tag.attributes)
        .filter(attribute => !attribute.uri).map(attribute => [attribute.local, groupedAttribute(attribute.value)]));
      matches.push(Object.freeze(attributes));
    }
    if (path === stopAt) throw rootReadComplete;
  });
  parser.on('closetag', () => { stack.pop(); });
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
  return selected;
}

const ownerDeclarations = {
  'Tags/Tag': 'tag',
  'Parameters/Parameter': 'parameter',
  'LocalTags/LocalTag': 'localTag',
} as const;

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
  let available = false;
  let controllerName: string | undefined, softwareRevision: string | undefined, processorType: string | undefined;
  const report = (code: string, path: string, message: string) => { diagnostics.push({ code, path, message }); };
  const finish = (): ExplodedPreviewIndex => {
    const scheduled = new Set(tasks.flatMap(task => task.scheduledPrograms.map(name => name.toUpperCase())));
    return Object.freeze({
      available, controllerName, softwareRevision, processorType, tasks: Object.freeze(tasks), programs: Object.freeze(programs), aois: Object.freeze(aois),
      unscheduledPrograms: Object.freeze(programs.filter(program => !scheduled.has(program.name.toUpperCase()))),
      declarations: Object.freeze(declarations), diagnostics: Object.freeze(diagnostics.sort((left, right) =>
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
      return await readMetadata(read, readHeader, readProjection, operation, entry, root, paths, stopAt);
    } catch (error) {
      if (error instanceof PreviewOperationError) throw error;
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
    operation.checkFileCount(source.entries.length);
    const inventory = indexPreviewEntries(source.entries, operation);
    diagnostics.push(...inventory.diagnostics);
    if (inventory.diagnostics.length) return finish();
    const files = inventory.entries.flatMap(entry => {
      if (!Number.isSafeInteger(entry.sizeBytes) || entry.sizeBytes < 0) {
        report('INVALID_PREVIEW_SIZE', entry.path, 'A verified preview file requires a nonnegative byte size.');
        return [];
      }
      const route = classifyPath(entry.path);
      if (route.diagnostic) diagnostics.push(route.diagnostic);
      return [{ ...route.entry, sizeBytes: entry.sizeBytes, supplierPath: entry.supplierPath }];
    });

    if (diagnostics.length) return finish();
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

    const metadataFiles = files.filter(entry => entry.role === 'descriptor'
      || entry.role === 'routine' || entry.collection === 'Tasks' || entry.collection === 'Tags' || entry.collection === 'DataTypes');
    const parsed = await scan(metadataFiles, async entry => {
      if (entry.role === 'descriptor') return metadata(entry, entry.owner?.kind === 'program' ? 'Program' : 'AddOnInstructionDefinition', Object.keys(ownerDeclarations));
      if (entry.role === 'routine') return metadata(entry, 'Routine');
      if (entry.collection === 'Tasks') return metadata(entry, 'Task', ['ScheduledPrograms/ScheduledProgram']);
      return metadata(entry, entry.collection === 'Tags' ? 'Tag' : 'DataType');
    });
    const byPath = new Map(metadataFiles.map((entry, index) => [entry.path, parsed[index]]));
    const rootAttributes = (entry: LayoutFile) => byPath.get(entry.path)?.get('')?.[0];
    const ownerGroups = new Map<string, LayoutFile[]>();
    for (const entry of files) {
      operation.check(entry.path);
      const attributes = rootAttributes(entry);
      if (entry.owner) {
        const group = ownerGroups.get(entry.owner.directory) ?? [];
        group.push(entry);
        ownerGroups.set(entry.owner.directory, group);
      } else if (entry.collection === 'Tasks' && attributes?.Name) {
        const schedules = byPath.get(entry.path)?.get('ScheduledPrograms/ScheduledProgram') ?? [];
        tasks.push(Object.freeze({ name: attributes.Name, sourcePath: entry.path,
          scheduledPrograms: Object.freeze(schedules.map(row => row.Name).filter(Boolean)) }));
      } else if ((entry.collection === 'Tags' || entry.collection === 'DataTypes') && attributes) {
        const item = declaration(attributes, entry.collection === 'Tags' ? 'tag' : 'dataType', entry.path);
        if (item) declarations.push(item);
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
      const owner = { kind, name: attributes?.Name || stem(descriptor.path), sourcePath: descriptor.path };
      const routines = entries.filter(entry => entry.role === 'routine').map(entry => {
        const attributes = rootAttributes(entry);
        const type = routineTypes.has(attributes?.Type ?? '') ? attributes!.Type as NormalizedRoutineType : 'Typeless';
        return { id: entry.path, name: attributes?.Name || stem(entry.path), type, sourcePath: entry.path };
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
      for (const [path, kind] of Object.entries(ownerDeclarations)) {
        for (const attributes of byPath.get(descriptor.path)?.get(path) ?? []) {
          const item = declaration(attributes, kind, descriptor.path, owner, true);
          if (item) declarations.push(item);
        }
      }
      for (const entry of entries) {
        const attributes = rootAttributes(entry);
        if (entry.collection === 'Tags' && attributes) {
          const item = declaration(attributes, 'tag', entry.path, owner);
          if (item) declarations.push(item);
        }
      }
      (kind === 'program' ? programs : aois).push(Object.freeze({ ...owner, routines: Object.freeze(routineEntries) }));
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
