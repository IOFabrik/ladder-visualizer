import { SaxesParser } from 'saxes';
import type { PlcResource } from '../types';
import { indexExplodedPreview, type ExplodedPreviewDeclaration, type ExplodedPreviewIndex, type ExplodedPreviewOwner, type ExplodedPreviewPropertyEntry, type ExplodedPreviewRoutineEntry, type VerifiedExplodedPreviewSource } from '../parsers/exploded-preview/index-exploded-preview';
import { canonicalPreviewPath, type PreviewDiagnostic } from '../parsers/exploded-preview/inventory';
import { loadExplodedPreviewDeclaration, type ExplodedPreviewDeclarationResult } from '../parsers/exploded-preview/load-exploded-preview-declaration';
import { loadExplodedPreviewRoutine, type ExplodedPreviewRoutineResult } from '../parsers/exploded-preview/load-exploded-preview-routine';
import { loadExplodedPreviewProperties, type ExplodedPreviewPropertyResult } from '../parsers/exploded-preview/load-exploded-preview-properties';
import { completeAOIParameters } from '../parsers/exploded-preview/selected-owner-scope';
import { createSourceSizeError, inspectXmlResources } from '../parsers/resource-guards';
import { createPreviewOperation, DEFAULT_PREVIEW_RESOURCE_LIMITS, PreviewOperationError, previewNodeLimitMessage } from '../parsers/exploded-preview/operation';
import { classifyPath } from '../parsers/exploded-preview/v2/layout';
import { compareRoutineSources } from './compareRoutineSources';
import { diffProperties } from './matching';
import { declarationOrder, diffControllerInfo, diffDataTypes, taskOwnsProgramDeclaration } from './diffControllers';
import type { GitPreviewFileChange } from './compareExplodedPreviews';
import type { ChangeKind, CorrespondenceIssue, DataTypeDiff, PropertyChange, RoutineDiff } from './types';

/** Inputs belong to one immutable, verified capture. Projections never replace originals. */
export type BoundedPreviewRevisionInput =
  | { readonly state: 'present'; readonly source: VerifiedExplodedPreviewSource }
  | { readonly state: 'absent' }
  | { readonly state: 'unavailable'; readonly diagnostics: readonly PreviewDiagnostic[] };

export type BoundedPreviewSelection =
  | { readonly type: 'declaration'; readonly entry: ExplodedPreviewDeclaration }
  | { readonly type: 'routine'; readonly entry: ExplodedPreviewRoutineEntry; readonly owner: ExplodedPreviewOwner }
  | { readonly type: 'properties'; readonly entry: ExplodedPreviewPropertyEntry }
  | { readonly type: 'protected'; readonly attributes: Readonly<Record<string, string>> }
  | { readonly type: 'file' };

export interface BoundedPreviewItem {
  readonly id: string;
  readonly kind: ExplodedPreviewDeclaration['kind'] | ExplodedPreviewPropertyEntry['kind'] | 'routine' | 'protected' | 'file';
  readonly path: string;
  readonly name: string;
  readonly ownerPath?: string;
  readonly selection: BoundedPreviewSelection;
}
export interface BoundedPreviewRevision {
  readonly state: 'present' | 'absent' | 'unavailable';
  readonly index?: ExplodedPreviewIndex;
  readonly items: readonly BoundedPreviewItem[];
  readonly diagnostics: readonly PreviewDiagnostic[];
}
export type BoundedPreviewState = 'changed' | 'source-only' | 'unchanged' | 'unavailable';
export interface BoundedPreviewDiagnostic extends PreviewDiagnostic {
  readonly revision?: 'previous' | 'current' | 'shared';
}
export interface BoundedPreviewSubject {
  readonly id: string;
  readonly file: GitPreviewFileChange;
  readonly state: BoundedPreviewState;
  readonly source: 'identical' | 'different' | 'unavailable';
  readonly previousIds: readonly string[];
  readonly currentIds: readonly string[];
  /** Verified semantic pairs only; their containing subject retains the physical source. */
  readonly itemChanges: readonly { readonly previousId?: string; readonly currentId?: string; readonly kind: ChangeKind }[];
  readonly diagnostics: readonly BoundedPreviewDiagnostic[];
}
export interface BoundedPreviewValue {
  readonly item: BoundedPreviewItem;
  readonly declaration?: ExplodedPreviewDeclarationResult;
  readonly routine?: ExplodedPreviewRoutineResult;
  readonly properties?: ExplodedPreviewPropertyResult;
}
export interface BoundedPreviewDetailEntry {
  readonly previous?: BoundedPreviewValue;
  readonly current?: BoundedPreviewValue;
  readonly changes: readonly PropertyChange[];
  readonly routineDiff?: RoutineDiff;
  readonly dataTypeDiff?: DataTypeDiff;
  readonly changeKind?: ChangeKind;
}
export interface BoundedPreviewDetail {
  readonly identity: string;
  readonly id: string;
  readonly state: BoundedPreviewState | 'context';
  readonly entries: readonly BoundedPreviewDetailEntry[];
  readonly diagnostics: readonly BoundedPreviewDiagnostic[];
}
export interface BoundedPreviewComparison {
  readonly identity: string;
  readonly previous: BoundedPreviewRevision;
  readonly current: BoundedPreviewRevision;
  /** Compact records only. Normalized values and diff payloads live in one active detail pair. */
  readonly subjects: readonly BoundedPreviewSubject[];
  resolve(id: string, signal?: AbortSignal): Promise<BoundedPreviewDetail>;
  /** Release the active selected model after its caller cancels or closes the selection. */
  releaseDetail(): void;
  dispose(): void;
}
export interface PrepareBoundedPreviewComparisonInput {
  readonly identity: string;
  readonly previous: BoundedPreviewRevisionInput;
  readonly current: BoundedPreviewRevisionInput;
  readonly files: readonly GitPreviewFileChange[];
  /** Maximum bytes per verified file. An explicit limit also applies to selected responses. */
  readonly resourceLimits?: { readonly maxSourceBytes?: number };
  /** Total inventory, including companion files and the manifest. Defaults to maxSourceBytes. */
  readonly maxRevisionBytes?: number;
  /** Reads shared by both sides of each detail, including projections. Defaults to maxRevisionBytes. */
  readonly maxDetailBytes?: number;
  readonly signal?: AbortSignal;
}

// A WebView can own several reviews. Their parsing jobs still share one writer.
let jobs: Promise<void> = Promise.resolve();
function serial<T>(action: () => Promise<T>): Promise<T> {
  const result = jobs.then(action);
  jobs = result.then(() => {}, () => {});
  return result;
}
const cancelled = () => new DOMException('The comparison was cancelled or disposed.', 'AbortError');
const check = (closed: boolean, signal?: AbortSignal) => { if (closed || signal?.aborted) throw cancelled(); };
const notice = (code: string, path: string, message: string): PreviewDiagnostic => ({ code, path, message });
const compact = (issues: readonly BoundedPreviewDiagnostic[]) => [...new Map(issues.map(issue =>
  [JSON.stringify([issue.code, issue.path, issue.message, issue.revision]), Object.freeze({ ...issue, message: issue.message.slice(0, 4096) })])).values()].slice(0, 64);
const nodeLimit = DEFAULT_PREVIEW_RESOURCE_LIMITS.maxXmlNodes;

interface Revision extends BoundedPreviewRevision { source?: VerifiedExplodedPreviewSource; sizes: ReadonlyMap<string, number> }

async function waitForSource<T>(action: () => Promise<T>, path: string, signal?: AbortSignal): Promise<T> {
  const operation = createPreviewOperation({ signal });
  try { return await operation.wait(action, path); }
  finally { operation.dispose(); }
}

async function header(source: VerifiedExplodedPreviewSource, path: string, size: number, signal?: AbortSignal) {
  const bytes = await waitForSource(() => source.readXmlHeader ? source.readXmlHeader(path, Math.min(size, 16 * 1024))
    : source.readBytes(path, { offset: 0, length: Math.min(size, 16 * 1024) }), path, signal);
  const parser = new SaxesParser({ xmlns: true });
  let result: { name: string; attributes: Readonly<Record<string, string>> } | undefined;
  const done = {};
  parser.on('opentag', tag => {
    result = { name: tag.uri ? `{${tag.uri}}${tag.local}` : tag.local,
      attributes: Object.freeze(Object.fromEntries(Object.values(tag.attributes).filter(attr => !attr.uri).map(attr => [attr.local, attr.value]))) };
    throw done;
  });
  parser.on('doctype', () => { throw new Error('XML directives are unsupported.'); });
  try { parser.write(new TextDecoder('utf-8', { fatal: true }).decode(bytes)); }
  catch (error) { if (error !== done) throw error; }
  return result;
}

function normalizedSource(input: VerifiedExplodedPreviewSource): VerifiedExplodedPreviewSource {
  const suppliers = new Map(input.entries.map(entry => [canonicalPreviewPath(entry.path) ?? entry.path, entry.path]));
  const entries = input.entries.map(entry => Object.freeze({ ...entry, path: canonicalPreviewPath(entry.path) ?? entry.path }));
  const adapt = <Arguments extends unknown[]>(read: (path: string, ...args: Arguments) => Promise<Uint8Array>) => {
    const bound = read.bind(input);
    return (path: string, ...args: Arguments) => bound(suppliers.get(path) ?? path, ...args);
  };
  return {
    entries: Object.freeze(entries), readBytes: adapt(input.readBytes),
    ...(input.withSignal ? { withSignal: (signal: AbortSignal) => normalizedSource(input.withSignal!(signal)) } : {}),
    ...(input.readXmlHeader ? { readXmlHeader: adapt(input.readXmlHeader) } : {}),
    ...(input.readXmlMetadata ? { readXmlMetadata: adapt(input.readXmlMetadata) } : {}),
    ...(input.readXmlSchema ? { readXmlSchema: adapt(input.readXmlSchema) } : {}),
    ...(input.readXmlDeclaration ? { readXmlDeclaration: adapt(input.readXmlDeclaration) } : {}),
    ...(input.readXmlDeclarationSchema ? { readXmlDeclarationSchema: adapt(input.readXmlDeclarationSchema) } : {}),
    ...(input.readXmlProperties ? { readXmlProperties: adapt(input.readXmlProperties) } : {}),
  };
}

async function revision(input: BoundedPreviewRevisionInput, side: string, maxFileBytes: number, maxRevisionBytes: number, signal: AbortSignal): Promise<Revision> {
  if (input.state !== 'present') return { state: input.state, items: [], diagnostics: input.state === 'unavailable' ? compact(input.diagnostics) : [], sizes: new Map() };
  check(false, signal);
  const source = normalizedSource(signal ? input.source.withSignal?.(signal) ?? input.source : input.source), entries = source.entries;
  const sizes = new Map(entries.map(entry => [entry.path, entry.sizeBytes]));
  if (entries.length > DEFAULT_PREVIEW_RESOURCE_LIMITS.maxFiles || entries.some(entry => !Number.isSafeInteger(entry.sizeBytes) || entry.sizeBytes < 0 || entry.sizeBytes > maxFileBytes)
    || entries.reduce((total, entry) => total + entry.sizeBytes, 0) > maxRevisionBytes) {
    return { state: 'unavailable', items: [], sizes,
      diagnostics: [notice('PREVIEW_CAPTURE_LIMIT_EXCEEDED', '', 'The captured preview exceeds the file or byte limit.')] };
  }
  // Non-PLC siblings remain physical subjects and exact originals. They cannot
  // prevent supported metadata from supplying the independent navigation tree.
  const index = await indexExplodedPreview({ ...source, entries: source.entries.filter(entry => classifyPath(entry.path).entry.role !== 'unsupported') },
    { signal, readConcurrency: 1, resourceLimits: { maxSourceBytes: maxRevisionBytes } });
  if (!index.available) return { state: 'unavailable', index, items: [], diagnostics: compact(index.diagnostics), sizes };
  const items: BoundedPreviewItem[] = [];
  const add = (kind: BoundedPreviewItem['kind'], path: string, name: string, selection: BoundedPreviewSelection, ownerPath?: string) => {
    items.push(Object.freeze({ id: JSON.stringify([side, kind, path, name, items.length]), kind, path, name, selection, ...(ownerPath ? { ownerPath } : {}) }));
  };
  const protectedPaths = new Set<string>();
  for (const entry of index.propertyEntries ?? []) {
    check(false, signal);
    if ((entry.kind === 'aoi' || entry.kind === 'program') && !entry.attributes.Name) {
      try {
        const root = await header(source, entry.sourcePath, sizes.get(entry.sourcePath) ?? 0, signal);
        if (root?.name === 'EncodedData') {
          protectedPaths.add(entry.sourcePath);
          add('protected', entry.sourcePath, root.attributes.Name || entry.name, { type: 'protected', attributes: root.attributes });
          continue;
        }
      } catch { check(false, signal); /* An unreadable owner remains unavailable through its indexed identity. */ }
    }
    add(entry.kind, entry.sourcePath, entry.name, { type: 'properties', entry });
  }
  for (const entry of index.declarations) add(entry.kind, entry.sourcePath, entry.name, { type: 'declaration', entry }, entry.ownerPath);
  for (const owner of [...index.programs, ...index.aois]) for (const entry of owner.routines) {
    add('routine', entry.sourcePath, entry.name, { type: 'routine', entry, owner }, owner.sourcePath);
  }
  const represented = new Set(items.flatMap(item => [item.path, ...(item.selection.type === 'routine'
    ? item.selection.entry.structuredTextSources?.map(source => source.path) ?? [] : [])]));
  for (const entry of entries) {
    if (represented.has(entry.path) || ['manifest', 'attributes', 'options'].includes(classifyPath(entry.path).entry.role)) continue;
    const unnamed = index.diagnostics.some(issue => issue.path === entry.path && issue.code === 'UNAVAILABLE_PREVIEW_ENTITY_IDENTITY');
    add('file', entry.path, unnamed ? 'Unnamed entry' : entry.path.split('/').pop() ?? entry.path, { type: 'file' });
  }
  // Keep the complete bounded index evidence. Truncating it could turn an
  // unavailable declaration scope in a later file into a fabricated absence.
  const diagnostics = Object.freeze(index.diagnostics.filter(issue => !protectedPaths.has(issue.path)));
  return { state: 'present', index, source, sizes, items: Object.freeze(items), diagnostics };
}

function identity(item: BoundedPreviewItem, revision: Revision): string | undefined {
  // The controller root is the project subject. Loading verifies its properties.
  if (item.kind === 'controller' && item.selection.type === 'properties') return JSON.stringify(['controller']);
  if (!item.name || item.selection.type === 'file') return undefined;
  if (item.selection.type === 'properties' && !item.selection.entry.attributes.Name) return undefined;
  if (item.selection.type === 'routine' && item.selection.owner.nameAvailable === false) return undefined;
  const owner = item.ownerPath && [...revision.index?.programs ?? [], ...revision.index?.aois ?? []].find(entry => entry.sourcePath === item.ownerPath);
  if (owner && owner.nameAvailable === false) return undefined;
  return JSON.stringify([item.kind, owner ? [owner.kind, owner.name] : null, item.name,
    item.selection.type === 'declaration' ? item.selection.entry.scope : null]);
}
function owned(revision: Revision, path: string): BoundedPreviewItem[] {
  return revision.items.filter(item => item.path === path || item.selection.type === 'routine'
    && item.selection.entry.structuredTextSources?.some(entry => entry.path === path));
}
function groups(revision: Revision) {
  const result = new Map<string, BoundedPreviewItem[]>();
  for (const item of revision.items) {
    const key = identity(item, revision);
    if (key) result.set(key, [...result.get(key) ?? [], item]);
  }
  return result;
}

/** Whole originals are compared in fixed-size ranges; comparison summaries never retain them. */
async function sourceStatus(previous: Revision, current: Revision, oldPath: string, path: string, signal?: AbortSignal): Promise<BoundedPreviewSubject['source']> {
  check(false, signal);
  if (previous.state === 'unavailable' || current.state === 'unavailable') return 'unavailable';
  const oldSize = previous.sizes.get(oldPath), newSize = current.sizes.get(path);
  if (oldSize === undefined || newSize === undefined) return oldSize === newSize ? 'identical' : 'different';
  if (oldSize !== newSize) return 'different';
  const oldSource = signal ? previous.source!.withSignal?.(signal) ?? previous.source! : previous.source!;
  const newSource = signal ? current.source!.withSignal?.(signal) ?? current.source! : current.source!;
  try {
    for (let offset = 0; offset < oldSize; offset += 64 * 1024) {
      check(false, signal);
      const length = Math.min(64 * 1024, oldSize - offset);
      const before = await waitForSource(() => oldSource.readBytes(oldPath, { offset, length }), oldPath, signal);
      const after = await waitForSource(() => newSource.readBytes(path, { offset, length }), path, signal);
      if (before.length !== length || after.length !== length) return 'unavailable';
      if (before.some((byte, index) => byte !== after[index])) return 'different';
    }
    return 'identical';
  } catch { check(false, signal); return 'unavailable'; }
}

type DetailBudget = { bytes: number; nodes: number; maxBytes: number };

/** One detail job shares its source/node allowance across both sides and dependency projections. */
function boundedSource(source: VerifiedExplodedPreviewSource, budget: DetailBudget, signal: AbortSignal): VerifiedExplodedPreviewSource {
  if (signal) source = source.withSignal?.(signal) ?? source;
  const count = (bytes: Uint8Array, path: string, xml: boolean) => {
    check(false, signal);
    if (bytes.length > budget.maxBytes - budget.bytes) throw new PreviewOperationError({ ...createSourceSizeError(budget.maxBytes), location: { path } });
    budget.bytes += bytes.length;
    if (xml) {
      const failure = inspectXmlResources(new TextDecoder('utf-8', { fatal: true }).decode(bytes), {
        ...DEFAULT_PREVIEW_RESOURCE_LIMITS, maxXmlNodes: nodeLimit - budget.nodes,
      }, { signal }, nodes => { budget.nodes += nodes; });
      if (failure) throw new PreviewOperationError({ ...failure,
        ...(failure.code === 'XML_NODE_LIMIT_EXCEEDED' ? { message: previewNodeLimitMessage(nodeLimit, nodeLimit - budget.nodes), cause: failure } : {}),
        location: { ...failure.location, path } });
    }
    return bytes;
  };
  const wrap = <Arguments extends unknown[]>(read: (path: string, ...args: Arguments) => Promise<Uint8Array>, xml: boolean) =>
    async (path: string, ...args: Arguments) => {
      check(false, signal);
      return count(await read(path, ...args), path, xml);
    };
  return { entries: source.entries,
    readBytes: async (path, range) => {
      const request = wrap(source.readBytes.bind(source), /\.xml$/i.test(path));
      return request(path, range);
    },
    ...(source.readXmlHeader ? { readXmlHeader: wrap(source.readXmlHeader.bind(source), true) } : {}),
    ...(source.readXmlMetadata ? { readXmlMetadata: wrap(source.readXmlMetadata.bind(source), true) } : {}),
    ...(source.readXmlSchema ? { readXmlSchema: wrap(source.readXmlSchema.bind(source), true) } : {}),
    ...(source.readXmlDeclaration ? { readXmlDeclaration: wrap(source.readXmlDeclaration.bind(source), true) } : {}),
    ...(source.readXmlDeclarationSchema ? { readXmlDeclarationSchema: wrap(source.readXmlDeclarationSchema.bind(source), true) } : {}),
    ...(source.readXmlProperties ? { readXmlProperties: wrap(source.readXmlProperties.bind(source), true) } : {}),
  };
}

function valueModel(value: BoundedPreviewValue | undefined): object | undefined {
  return value?.declaration?.model?.value ?? value?.properties?.model?.value;
}
function available(value: BoundedPreviewValue): boolean {
  return value.item.kind === 'protected' || !!valueModel(value) || !!value.routine?.routine;
}
function valueDiagnostics(value: BoundedPreviewValue): readonly PreviewDiagnostic[] {
  return value.declaration?.diagnostics ?? value.properties?.diagnostics ?? value.routine?.diagnostics
    ?? (value.item.kind === 'protected' ? [notice('PROTECTED_PREVIEW_CONTENT', value.item.path, 'Protected content differs only as captured source. Use Raw to inspect its original bytes.')] : []);
}
const jobDiagnostics = (diagnostics: readonly PreviewDiagnostic[]) => diagnostics.map(issue => issue.code === 'XML_NODE_LIMIT_EXCEEDED'
  ? { ...issue, message: previewNodeLimitMessage(nodeLimit) } : issue);
function boundedGraph(value: unknown): boolean {
  const seen = new Set<object>(), pending = [value];
  while (pending.length) {
    const next = pending.pop();
    if (!next || typeof next !== 'object' || seen.has(next)) continue;
    seen.add(next);
    if (seen.size > nodeLimit) return false;
    if (next instanceof Map || next instanceof Set) { for (const entry of next.values()) pending.push(entry); }
    else for (const entry of Object.values(next)) pending.push(entry);
  }
  return true;
}

function aoiParameterHeaders(value: BoundedPreviewValue | undefined, index: ExplodedPreviewIndex | undefined) {
  if (value?.properties?.model?.kind !== 'aoi' || !index) return undefined;
  const owner = index.aois.find(owner => owner.sourcePath === value.item.path);
  if (!owner?.declarationCollections) return undefined;
  return completeAOIParameters(index, owner);
}

function compare(previous: BoundedPreviewValue | undefined, current: BoundedPreviewValue | undefined,
  physicalPaths: ReadonlySet<string>, previousIndex?: ExplodedPreviewIndex, currentIndex?: ExplodedPreviewIndex): { entry: BoundedPreviewDetailEntry; unavailable?: string } {
  if ([previous, current].some(value => value && !available(value))) return { entry: { previous, current, changes: [] }, unavailable: 'This entry cannot supply a supported comparison model.' };
  if (previous?.item.kind === 'protected' || current?.item.kind === 'protected') return { entry: { previous, current, changes: [] } };
  const changeKind: ChangeKind = previous ? current ? 'modified' : 'removed' : 'added';
  if (previous?.routine || current?.routine) {
    const before = previous?.routine, after = current?.routine;
    const beforeDoc = before?.comparisonDocument, afterDoc = after?.comparisonDocument;
    const oldResource = beforeDoc?.resources.find((resource): resource is Extract<PlcResource, { kind: 'routine' }> => resource.kind === 'routine');
    const newResource = afterDoc?.resources.find((resource): resource is Extract<PlcResource, { kind: 'routine' }> => resource.kind === 'routine');
    const selection = current?.item.selection.type === 'routine' ? current.item.selection : previous?.item.selection.type === 'routine' ? previous.item.selection : undefined;
    const owner = { kind: selection?.owner.kind ?? 'program' as const, name: selection?.owner.name ?? '' };
    const compared = compareRoutineSources(beforeDoc, afterDoc, oldResource, newResource, owner);
    let routineDiff = compared.diff;
    const sidecars = [...before?.structuredTextSources ?? [], ...after?.structuredTextSources ?? []];
    if (sidecars.length && routineDiff) {
      const descriptor = physicalPaths.has(current?.item.path ?? previous!.item.path);
      const sidecarLabels = new Set(sidecars.map(source => source.onlineEditType));
      const selectedLabels = new Set(sidecars.filter(source => physicalPaths.has(source.path)).map(source => source.onlineEditType));
      const edits = (routineDiff.editComparisons ?? (!compared.available ? compared.editComparisons : undefined))?.filter(edit => selectedLabels.has(edit.onlineEditType)
        || descriptor && !sidecarLabels.has(edit.onlineEditType));
      const propertyChanges = descriptor ? routineDiff.propertyChanges : undefined;
      const stDiff = selectedLabels.has(undefined) ? routineDiff.stDiff : undefined;
      routineDiff = propertyChanges?.length || stDiff || edits?.some(edit => edit.state === 'changed') || descriptor && changeKind !== 'modified'
        ? { ...routineDiff, propertyChanges, stDiff, editComparisons: edits?.length ? edits : undefined } : undefined;
    }
    return { entry: { previous, current, changes: routineDiff?.propertyChanges ?? [], routineDiff,
      ...(routineDiff ? { changeKind: routineDiff.kind } : {}) }, ...(!compared.available ? { unavailable: compared.reason } : {}) };
  }
  const oldDeclaration = previous?.declaration?.model, newDeclaration = current?.declaration?.model;
  if (oldDeclaration?.kind === 'dataType' || newDeclaration?.kind === 'dataType') {
    const correspondence: CorrespondenceIssue[] = [];
    const dataTypeDiff = diffDataTypes(oldDeclaration?.kind === 'dataType' ? [oldDeclaration.value] : [],
      newDeclaration?.kind === 'dataType' ? [newDeclaration.value] : [], correspondence)[0];
    return { entry: { previous, current, changes: dataTypeDiff?.propertyChanges ?? [], dataTypeDiff,
      ...(dataTypeDiff ? { changeKind: dataTypeDiff.kind } : {}) }, ...(correspondence.length
      ? { unavailable: 'These captured data type members do not establish unique available counterparts.' } : {}) };
  }
  const before = valueModel(previous) as Record<string, unknown> | undefined, after = valueModel(current) as Record<string, unknown> | undefined;
  const verifiedTaskAssignments = [previous, current].every(value => {
    const model = value?.properties?.model, context = value?.properties?.assignmentContext;
    return model?.kind === 'program' && context?.available
      && taskOwnsProgramDeclaration(model.value, context.programs, context.tasks);
  });
  const keys = [...new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})])].filter(key => !['id', 'category', 'resolution', 'provenance'].includes(key)
    && !(verifiedTaskAssignments && key === 'executingTaskName'));
  const oldProperties = previous?.properties?.model, newProperties = current?.properties?.model;
  const changes = oldProperties?.kind === 'controller' || newProperties?.kind === 'controller'
    ? diffControllerInfo(oldProperties?.kind === 'controller' ? oldProperties.value : undefined,
      newProperties?.kind === 'controller' ? newProperties.value : undefined).changes
    : diffProperties(before ?? {}, after ?? {}, keys);
  const oldParameters = aoiParameterHeaders(previous, previousIndex), newParameters = aoiParameterHeaders(current, currentIndex);
  if (oldParameters && newParameters) changes.push(...declarationOrder(oldParameters, newParameters, 'parameterOrder'));
  return { entry: { previous, current, changes, ...(changes.length || changeKind !== 'modified' ? { changeKind } : {}) } };
}

/** Prepare Git subjects once; resolve bounded details only from their immutable captured pair. */
export async function prepareBoundedPreviewComparison(input: PrepareBoundedPreviewComparisonInput): Promise<BoundedPreviewComparison> {
  if (!input.identity || input.files.length > 4096) throw new Error('Invalid bounded comparison request.');
  const requested = input.resourceLimits?.maxSourceBytes;
  const maxSourceBytes = requested ?? DEFAULT_PREVIEW_RESOURCE_LIMITS.maxSourceBytes;
  const maxSelectedBytes = requested ?? DEFAULT_PREVIEW_RESOURCE_LIMITS.maxSelectedBytes;
  const maxRevisionBytes = input.maxRevisionBytes ?? maxSourceBytes;
  const maxDetailBytes = input.maxDetailBytes ?? maxRevisionBytes;
  if (![maxSourceBytes, maxRevisionBytes, maxDetailBytes].every(value => Number.isSafeInteger(value) && value >= 0)) {
    throw new RangeError('Comparison byte limits must be nonnegative safe integers.');
  }
  const captureIdentity = input.identity;
  const files = Object.freeze(input.files.map(file => Object.freeze({ ...file })));
  if (new Set(files.map(file => file.path)).size !== files.length) throw new Error('Duplicate physical Git subjects.');
  const lifetime = new AbortController();
  const signal = input.signal ? AbortSignal.any([input.signal, lifetime.signal]) : lifetime.signal;
  let closed = false;
  const previous = await serial(() => revision(input.previous, `${captureIdentity}:previous`, maxSourceBytes, maxRevisionBytes, signal));
  const current = await serial(() => revision(input.current, `${captureIdentity}:current`, maxSourceBytes, maxRevisionBytes, signal));
  check(closed, signal);
  const oldGroups = groups(previous), newGroups = groups(current);
  const summaries: BoundedPreviewSubject[] = [];
  let cached: BoundedPreviewDetail | undefined;
  let detailEpoch = 0;
  let selectedJob: AbortController | undefined;
  const subjects = new Map<string, { file: GitPreviewFileChange; source: BoundedPreviewSubject['source']; before: BoundedPreviewItem[]; after: BoundedPreviewItem[]; valid: boolean }>();

  async function load(item: BoundedPreviewItem, context: Revision, budget: DetailBudget, activeSignal: AbortSignal): Promise<BoundedPreviewValue> {
    const selection = item.selection;
    if (!context.source || !context.index || selection.type === 'file' || selection.type === 'protected') return { item };
    const source = boundedSource(context.source, budget, activeSignal);
    const options = { signal: activeSignal, readConcurrency: 1, resourceLimits: {
      maxSourceBytes: Math.min(maxRevisionBytes, budget.maxBytes - budget.bytes), maxSelectedBytes,
      maxXmlNodes: Math.max(0, nodeLimit - budget.nodes),
    } };
    const loaded: BoundedPreviewValue = selection.type === 'declaration'
      ? { item, declaration: await loadExplodedPreviewDeclaration(source, context.index, selection.entry, options) }
      : selection.type === 'properties'
        ? { item, properties: await loadExplodedPreviewProperties(source, context.index, selection.entry, options) }
        : { item, routine: await loadExplodedPreviewRoutine(source, context.index, selection.entry.id, { ...options, comparisonSource: true }) };
    const result: BoundedPreviewValue = { ...loaded,
      ...(loaded.declaration ? { declaration: { ...loaded.declaration, diagnostics: jobDiagnostics(loaded.declaration.diagnostics) } } : {}),
      ...(loaded.properties ? { properties: { ...loaded.properties, diagnostics: jobDiagnostics(loaded.properties.diagnostics) } } : {}),
      ...(loaded.routine ? { routine: { ...loaded.routine, diagnostics: jobDiagnostics(loaded.routine.diagnostics) } } : {}),
    };
    const failure = valueDiagnostics(result).find(issue => /LIMIT_EXCEEDED$/.test(issue.code));
    if (failure) throw new PreviewOperationError({ code: failure.code, message: failure.message, location: { path: failure.path } });
    if (!boundedGraph(result)) throw new Error('PREVIEW_DETAIL_LIMIT_EXCEEDED');
    return result;
  }

  async function detail(id: string, requestSignal?: AbortSignal, epoch = detailEpoch): Promise<BoundedPreviewDetail> {
    const selectionSignal = requestSignal ? AbortSignal.any([signal, requestSignal]) : signal;
    check(closed, selectionSignal);
    if (epoch !== detailEpoch) throw cancelled();
    if (cached?.id === id) return cached;
    cached = undefined;
    const subject = subjects.get(id);
    const selectedOld = previous.items.find(item => item.id === id), selectedNew = current.items.find(item => item.id === id);
    const selected = selectedOld ?? selectedNew;
    if (!subject && !selected) throw new Error('The selected entry does not belong to this captured comparison.');
    const key = selected && identity(selected, selectedOld ? previous : current);
    const before = subject?.before ?? (key ? oldGroups.get(key) ?? [] : selectedOld ? [selectedOld] : []);
    const after = subject?.after ?? (key ? newGroups.get(key) ?? [] : selectedNew ? [selectedNew] : []);
    const physicalSubjects = subject ? [subject] : [...subjects.values()].filter(candidate =>
      candidate.before.some(item => item === selectedOld) || candidate.after.some(item => item === selectedNew));
    const physicalPaths = new Set(physicalSubjects.map(physical => physical.file.path));
    const contextOnly = !subject && physicalSubjects.length === 0 && previous.state !== 'absent' && current.state !== 'absent';
    const relevantPaths = new Set([...before, ...after].flatMap(item => [item.path, ...(item.ownerPath ? [item.ownerPath] : [])]));
    const diagnostics: BoundedPreviewDiagnostic[] = [previous, current].flatMap((revision, position) => revision.diagnostics.filter(issue =>
      revision.state === 'unavailable' || !issue.path || relevantPaths.has(issue.path)).map(issue => ({ ...issue,
      revision: position === 0 ? 'previous' as const : 'current' as const })));
    const entries: BoundedPreviewDetailEntry[] = [];
    const correspondences: BoundedPreviewDetailEntry[] = [];
    const budget: DetailBudget = { bytes: 0, nodes: 0, maxBytes: maxDetailBytes }, job = new AbortController();
    selectedJob = job;
    const activeSignal = AbortSignal.any([selectionSignal, job.signal]);
    let activeRevision: BoundedPreviewDiagnostic['revision'] = 'shared';
    let unavailable = previous.state === 'unavailable' || current.state === 'unavailable' || subject?.valid === false
      || physicalSubjects.some(physical => physical.source === 'unavailable');
    const counterpartKnown = (revision: Revision, path: string) => revision.state === 'absent' || revision.state === 'present' && !revision.sizes.has(path);
    const used = new Set<BoundedPreviewItem>();
    try {
      for (const item of [...before, ...after]) {
        check(closed, activeSignal);
        if (used.has(item)) continue;
        const old = before.includes(item), context = old ? previous : current, other = old ? current : previous;
        const logical = identity(item, context);
        const opposite = logical ? (old ? after : before).filter(candidate => identity(candidate, other) === logical) : [];
        const ambiguous = !logical || (old ? oldGroups : newGroups).get(logical)?.length !== 1 || opposite.length > 1
          || opposite.length === 1 && (old ? newGroups : oldGroups).get(logical)?.length !== 1;
        const match = ambiguous ? undefined : opposite[0];
        used.add(item); if (match) used.add(match);
        const oldItem = old ? item : match, newItem = old ? match : item;
        const path = old ? subject?.file.path ?? item.path : subject?.file.oldPath ?? subject?.file.path ?? item.path;
        const scopeUnavailable = other.diagnostics.some(issue => issue.path === path &&
          /(?:INVALID_PREVIEW_METADATA|UNAVAILABLE_PREVIEW_(?:DECLARATION_SCOPE|OWNER_IDENTITY|ENTITY_IDENTITY))/.test(issue.code));
        const missingUnknown = !match && !counterpartKnown(other, path) && (scopeUnavailable
          || (old ? after : before).some(candidate => candidate.selection.type === 'file' || candidate.kind === 'protected'));
        if (!ambiguous && !missingUnknown && previous.state !== 'unavailable' && current.state !== 'unavailable') {
          correspondences.push({ ...(oldItem ? { previous: { item: oldItem } } : {}),
            ...(newItem ? { current: { item: newItem } } : {}), changes: [] });
        }
        activeRevision = 'previous';
        const beforeValue = oldItem ? await load(oldItem, previous, budget, activeSignal) : undefined;
        activeRevision = 'current';
        const afterValue = newItem ? await load(newItem, current, budget, activeSignal) : undefined;
        if (beforeValue) diagnostics.unshift(...valueDiagnostics(beforeValue).map(issue => ({ ...issue, revision: 'previous' as const })));
        if (afterValue) diagnostics.unshift(...valueDiagnostics(afterValue).map(issue => ({ ...issue, revision: 'current' as const })));
        activeRevision = 'shared';
        if (ambiguous || missingUnknown || previous.state === 'unavailable' || current.state === 'unavailable') {
          unavailable = true;
          diagnostics.push(notice(ambiguous ? 'AMBIGUOUS_PREVIEW_CORRESPONDENCE' : 'UNAVAILABLE_PREVIEW_COUNTERPART', item.path,
            'These captured entries do not establish unique available counterparts. No addition or removal was inferred.'));
          entries.push({ previous: beforeValue, current: afterValue, changes: [] });
          continue;
        }
        if (contextOnly) {
          if ([beforeValue, afterValue].some(value => value && !available(value))) unavailable = true;
          entries.push({ previous: beforeValue, current: afterValue, changes: [] });
          continue;
        }
        const compared = compare(beforeValue, afterValue, physicalPaths, previous.index, current.index);
        if (compared.unavailable) { unavailable = true; diagnostics.push(notice('UNAVAILABLE_PREVIEW_COMPARISON', item.path, compared.unavailable)); }
        entries.push(compared.entry);
        if (!boundedGraph(entries)) throw new Error('PREVIEW_DETAIL_LIMIT_EXCEEDED');
      }
      if (!entries.length) unavailable = true;
      check(closed, activeSignal);
      const changed = entries.some(entry => entry.changeKind !== undefined);
      const physicalChange = physicalSubjects.some(physical => physical.source === 'different'
        || physical.file.oldPath !== undefined && physical.file.oldPath !== physical.file.path);
      const state: BoundedPreviewDetail['state'] = unavailable ? 'unavailable' : contextOnly ? 'context'
        : changed ? 'changed' : physicalChange ? 'source-only' : 'unchanged';
      const result: BoundedPreviewDetail = Object.freeze({ identity: captureIdentity, id, state, entries: Object.freeze(entries), diagnostics: compact(diagnostics) });
      cached = result;
      return result;
    } catch (error) {
      check(closed, activeSignal);
      const issue = error instanceof PreviewOperationError ? error.issue : undefined;
      const code = issue?.code ?? (error instanceof Error && /^[A-Z_]+$/.test(error.message) ? error.message : 'UNAVAILABLE_PREVIEW_COMPARISON');
      return Object.freeze({ identity: captureIdentity, id, state: 'unavailable', entries: Object.freeze(correspondences), diagnostics: compact([
        { ...notice(code, issue?.location?.path ?? subject?.file.path ?? selected?.path ?? '', issue?.message
          ?? 'This detail exceeded its budget or could not be interpreted. Other captured entries remain available. Use Raw for this file.'), revision: activeRevision },
        ...diagnostics,
      ]) });
    } finally {
      // A stopped loader may leave an uncooperative supplier unresolved. Retire
      // every job on exit so late bytes cannot reach inspection or normalization.
      job.abort();
      if (selectedJob === job) selectedJob = undefined;
    }
  }

  try {
    for (const [position, record] of files.entries()) {
      check(closed, signal);
      const file = Object.freeze({ ...record }), id = JSON.stringify(['subject', captureIdentity, position, file.path]), oldPath = file.oldPath ?? file.path;
      const valid = canonicalPreviewPath(file.path) === file.path && canonicalPreviewPath(oldPath) === oldPath
        && (!['renamed', 'copied'].includes(file.status) || !!file.oldPath);
      const before = valid ? owned(previous, oldPath) : [], after = valid ? owned(current, file.path) : [];
      const physical = (path: string, side: string): BoundedPreviewItem => ({ id: JSON.stringify([side, 'file', path]), kind: 'file', path,
        name: path.split('/').pop() ?? path, selection: { type: 'file' } });
      if (valid && !before.length && previous.sizes.has(oldPath)) before.push(physical(oldPath, 'previous'));
      if (valid && !after.length && current.sizes.has(file.path)) after.push(physical(file.path, 'current'));
      const source = valid ? await serial(() => sourceStatus(previous, current, oldPath, file.path, signal)) : 'unavailable';
      subjects.set(id, { file, source, before, after, valid });
      const prepared = await serial(() => detail(id));
      const itemChanges = prepared.entries.flatMap(entry => entry.changeKind ? [Object.freeze({
        ...(entry.previous ? { previousId: entry.previous.item.id } : {}),
        ...(entry.current ? { currentId: entry.current.item.id } : {}), kind: entry.changeKind,
      })] : []);
      summaries.push(Object.freeze({ id, file, source, state: prepared.state === 'context' ? 'unchanged' : prepared.state, previousIds: Object.freeze(before.map(item => item.id)), currentIds: Object.freeze(after.map(item => item.id)), itemChanges: Object.freeze(itemChanges), diagnostics: prepared.diagnostics.slice(0, 8) }));
      // Preparing every Git subject must not retain their full normalized values.
      cached = undefined;
    }
    check(closed, signal);
    return Object.freeze({ identity: captureIdentity, previous, current, subjects: Object.freeze(summaries),
      resolve: (id: string, requestSignal?: AbortSignal) => {
        const epoch = detailEpoch;
        return serial(() => detail(id, requestSignal, epoch));
      },
      releaseDetail() { detailEpoch += 1; selectedJob?.abort(); cached = undefined; },
      dispose() { closed = true; cached = undefined; previous.source = undefined; current.source = undefined; subjects.clear(); lifetime.abort(); },
    });
  } catch (error) { closed = true; lifetime.abort(); cached = undefined; throw error; }
}
