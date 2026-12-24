import type { PlcResource } from '../types';
import { indexExplodedPreview, type ExplodedPreviewDeclaration, type ExplodedPreviewIndex, type ExplodedPreviewOwner, type ExplodedPreviewPropertyEntry, type ExplodedPreviewRoutineEntry, type VerifiedExplodedPreviewSource } from '../parsers/exploded-preview/index-exploded-preview';
import { canonicalPreviewPath, type PreviewDiagnostic, type PreviewSourceEntry } from '../parsers/exploded-preview/inventory';
import { loadExplodedPreviewDeclaration, type ExplodedPreviewDeclarationResult } from '../parsers/exploded-preview/load-exploded-preview-declaration';
import { loadExplodedPreviewRoutine, type ExplodedPreviewRoutineResult } from '../parsers/exploded-preview/load-exploded-preview-routine';
import { loadExplodedPreviewProperties, type ExplodedPreviewPropertyResult } from '../parsers/exploded-preview/load-exploded-preview-properties';
import { completeAOIParameters } from '../parsers/exploded-preview/selected-owner-scope';
import { DEFAULT_PARSER_RESOURCE_LIMITS, createSourceSizeError, inspectXmlResources, type ParserResourceLimits } from '../parsers/resource-guards';
import { createPreviewOperation, PreviewOperationError, previewNodeLimitMessage, type PreviewResourceLimits } from '../parsers/exploded-preview/operation';
import { classifyPath } from '../parsers/exploded-preview/v2/layout';
import { documentIndex, groupBy } from '../source-elements';
import { compareRoutineSources } from './compareRoutineSources';
import { diffProperties } from './matching';
import { declarationOrder, diffControllerInfo, diffDataTypes, taskOwnsProgramDeclaration } from './diffControllers';
import type { ChangeKind, CorrespondenceIssue, DataTypeDiff, GitPreviewFileChange, PropertyChange, RoutineDiff } from './types';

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
  /** maxFiles applies to a revision, maxXmlNodes to both sides of a change, and maxSourceBytes to each side. */
  readonly resourceLimits?: Partial<PreviewResourceLimits>;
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
type Limits = ParserResourceLimits & Partial<PreviewResourceLimits>;
/** A ladder rung needs about 2 XML elements but more than 100 objects. */
const objectsPerNode = 10;

interface Revision extends BoundedPreviewRevision, ReturnType<typeof itemLookups> {
  source?: VerifiedExplodedPreviewSource;
  /** Every loader receives this one list, so its paths are checked once. */
  readonly entries: readonly PreviewSourceEntry[];
  /** Every captured file by canonical path. Its entry keeps the path that the source knows. */
  readonly files: ReadonlyMap<string, PreviewSourceEntry>;
}
const canonical = (path: string) => canonicalPreviewPath(path) ?? path;

async function waitForSource<T>(action: () => Promise<T>, path: string, signal?: AbortSignal): Promise<T> {
  const operation = createPreviewOperation({ signal });
  try { return await operation.wait(action, path); }
  finally { operation.dispose(); }
}

const projections = ['readXmlHeader', 'readXmlMetadata', 'readXmlSchema', 'readXmlDeclaration', 'readXmlDeclarationSchema', 'readXmlProperties'] as const;

/** The same files with another entry list. Every result passes through `inspect` first. */
function adaptSource(source: VerifiedExplodedPreviewSource, entries: readonly PreviewSourceEntry[],
  inspect: (bytes: Uint8Array, path: string, xml: boolean) => Uint8Array = bytes => bytes): VerifiedExplodedPreviewSource {
  const adapt = <Arguments extends unknown[]>(read: (path: string, ...args: Arguments) => Promise<Uint8Array>, projected: boolean) =>
    async (path: string, ...args: Arguments) => inspect(await read.call(source, path, ...args), canonical(path), projected || /\.xml$/i.test(path));
  return { entries, readBytes: adapt(source.readBytes, false), ...Object.fromEntries(projections.flatMap(name => {
    const read = source[name] as ((path: string, ...args: unknown[]) => Promise<Uint8Array>) | undefined;
    return read ? [[name, adapt(read, true)]] : [];
  })) };
}

async function revision(input: BoundedPreviewRevisionInput, side: string, limits: Limits, signal?: AbortSignal): Promise<Revision> {
  if (input.state !== 'present') return { state: input.state, items: [], entries: [], files: new Map(), ...itemLookups([]),
    diagnostics: input.state === 'unavailable' ? compact(input.diagnostics) : [] };
  check(false, signal);
  const source = signal ? input.source.withSignal?.(signal) ?? input.source : input.source;
  const entries = Object.freeze(source.entries.map(({ path, sizeBytes }) => Object.freeze({ path, sizeBytes })));
  const files = new Map(entries.map(entry => [canonical(entry.path), entry]));
  // Non-PLC siblings remain physical subjects and exact originals. They cannot
  // prevent supported metadata from supplying the independent navigation tree.
  // The caller already holds every byte, so a large project has no total limit.
  const index = await indexExplodedPreview(adaptSource(source, entries.filter(entry => classifyPath(canonical(entry.path)).entry.role !== 'unsupported')),
    { signal, readConcurrency: 1, resourceLimits: { ...limits, maxSourceBytes: Number.MAX_SAFE_INTEGER } });
  if (!index.available) return { state: 'unavailable', index, items: [], entries, files, ...itemLookups([]), diagnostics: compact(index.diagnostics) };
  const items: BoundedPreviewItem[] = [];
  const add = (kind: BoundedPreviewItem['kind'], path: string, name: string, selection: BoundedPreviewSelection, ownerPath?: string) => {
    items.push(Object.freeze({ id: JSON.stringify([side, kind, path, name, items.length]), kind, path, name, selection, ...(ownerPath ? { ownerPath } : {}) }));
  };
  const protectedPaths = new Set<string>();
  for (const entry of index.propertyEntries ?? []) {
    const { protectedAttributes: attributes, sourcePath, name } = entry;
    if (attributes) protectedPaths.add(sourcePath);
    add(attributes ? 'protected' : entry.kind, sourcePath, attributes?.Name || name, attributes ? { type: 'protected', attributes } : { type: 'properties', entry });
  }
  for (const entry of index.declarations) add(entry.kind, entry.sourcePath, entry.name, { type: 'declaration', entry }, entry.ownerPath);
  for (const owner of [...index.programs, ...index.aois]) for (const entry of owner.routines) {
    add('routine', entry.sourcePath, entry.name, { type: 'routine', entry, owner }, owner.sourcePath);
  }
  const represented = new Set(items.flatMap(itemPaths));
  const unnamed = new Set(index.diagnostics.filter(issue => issue.code === 'UNAVAILABLE_PREVIEW_ENTITY_IDENTITY').map(issue => issue.path));
  for (const path of files.keys()) {
    if (represented.has(path) || ['manifest', 'attributes', 'options'].includes(classifyPath(path).entry.role)) continue;
    add('file', path, unnamed.has(path) ? 'Unnamed entry' : path.split('/').pop() ?? path, { type: 'file' });
  }
  // Keep the complete bounded index evidence. Truncating it could turn an
  // unavailable declaration scope in a later file into a fabricated absence.
  const diagnostics = Object.freeze(index.diagnostics.filter(issue => !protectedPaths.has(issue.path)));
  return { state: 'present', index, source, entries, files, items: Object.freeze(items), ...itemLookups(items, index), diagnostics };
}

/** The logical identity that pairs an item with its counterpart in the other revision. */
function identity(item: BoundedPreviewItem, owner: ExplodedPreviewOwner | undefined): string | undefined {
  // The controller root is the project subject. Loading verifies its properties.
  if (item.kind === 'controller' && item.selection.type === 'properties') return JSON.stringify(['controller']);
  if (!item.name || item.selection.type === 'file') return undefined;
  if (item.selection.type === 'properties' && !item.selection.entry.attributes.Name) return undefined;
  if (item.selection.type === 'routine' && item.selection.owner.nameAvailable === false) return undefined;
  if (owner && owner.nameAvailable === false) return undefined;
  return JSON.stringify([item.kind, owner ? [owner.kind, owner.name] : null, item.name,
    item.selection.type === 'declaration' ? item.selection.entry.scope : null]);
}
const itemPaths = ({ path, selection }: BoundedPreviewItem) => [...new Set([path, ...(selection.type === 'routine'
  ? selection.entry.structuredTextSources?.map(source => source.path) ?? [] : [])])];
function itemLookups(items: readonly BoundedPreviewItem[], index?: ExplodedPreviewIndex) {
  const owners = new Map([...index?.programs ?? [], ...index?.aois ?? []].map(owner => [owner.sourcePath, owner]));
  const keys = new Map(items.map(item => [item, identity(item, item.ownerPath === undefined ? undefined : owners.get(item.ownerPath))]));
  return {
    byId: new Map(items.map(item => [item.id, item])),
    byPath: new Map([...groupBy(items.flatMap(item => itemPaths(item).map(path => ({ path, item }))), row => row.path)]
      .map(([path, rows]) => [path, rows.map(row => row.item)])),
    keys, byKey: groupBy(items.filter(item => keys.get(item)), item => keys.get(item)!),
  };
}

/** Whole originals are compared in fixed-size ranges; comparison summaries never retain them. */
async function sourceStatus(previous: Revision, current: Revision, oldPath: string, path: string, signal?: AbortSignal): Promise<BoundedPreviewSubject['source']> {
  check(false, signal);
  if (previous.state === 'unavailable' || current.state === 'unavailable') return 'unavailable';
  const before = previous.files.get(oldPath), after = current.files.get(path);
  if (!before || !after) return before === after ? 'identical' : 'different';
  if (before.sizeBytes !== after.sizeBytes) return 'different';
  const oldSource = signal ? previous.source!.withSignal?.(signal) ?? previous.source! : previous.source!;
  const newSource = signal ? current.source!.withSignal?.(signal) ?? current.source! : current.source!;
  try {
    for (let offset = 0; offset < before.sizeBytes; offset += 64 * 1024) {
      check(false, signal);
      const length = Math.min(64 * 1024, before.sizeBytes - offset);
      const oldBytes = await waitForSource(() => oldSource.readBytes(before.path, { offset, length }), oldPath, signal);
      const newBytes = await waitForSource(() => newSource.readBytes(after.path, { offset, length }), path, signal);
      if (oldBytes.length !== length || newBytes.length !== length) return 'unavailable';
      if (oldBytes.some((byte, index) => byte !== newBytes[index])) return 'different';
    }
    return 'identical';
  } catch { check(false, signal); return 'unavailable'; }
}

/** One detail job shares its source/node allowance across both sides and dependency projections. */
function boundedSource(source: VerifiedExplodedPreviewSource, entries: readonly PreviewSourceEntry[], budget: { bytes: number; nodes: number }, limits: Limits, signal: AbortSignal): VerifiedExplodedPreviewSource {
  const sourceLimit = 2 * limits.maxSourceBytes, nodeLimit = limits.maxXmlNodes;
  return adaptSource(source.withSignal?.(signal) ?? source, entries, (bytes, path, xml) => {
    check(false, signal);
    budget.bytes += bytes.length;
    if (budget.bytes > sourceLimit) throw new PreviewOperationError({ ...createSourceSizeError(sourceLimit), location: { path } });
    if (xml) {
      const failure = inspectXmlResources(new TextDecoder('utf-8', { fatal: true }).decode(bytes), {
        ...limits, maxXmlNodes: nodeLimit - budget.nodes,
      }, { signal }, nodes => { budget.nodes += nodes; });
      if (failure) throw new PreviewOperationError({ ...failure,
        ...(failure.code === 'XML_NODE_LIMIT_EXCEEDED' ? { message: previewNodeLimitMessage(nodeLimit, nodeLimit - budget.nodes), cause: failure } : {}),
        location: { ...failure.location, path } });
    }
    return bytes;
  });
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
const jobDiagnostics = (diagnostics: readonly PreviewDiagnostic[], nodeLimit: number) => diagnostics.map(issue => issue.code === 'XML_NODE_LIMIT_EXCEEDED'
  ? { ...issue, message: previewNodeLimitMessage(nodeLimit) } : issue);
/** Count the objects of each value once, and stop at the limit of the whole detail. */
function objectBudget(nodeLimit: number): (value: unknown) => void {
  const seen = new Set<object>();
  return value => {
    const pending = [value];
    while (pending.length) {
      const next = pending.pop();
      if (!next || typeof next !== 'object' || seen.has(next)) continue;
      seen.add(next);
      if (seen.size > objectsPerNode * nodeLimit) throw new Error('PREVIEW_DETAIL_LIMIT_EXCEEDED');
      if (next instanceof Map || next instanceof Set) { for (const entry of next.values()) pending.push(entry); }
      else for (const entry of Object.values(next)) pending.push(entry);
    }
  };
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
    const compared = compareRoutineSources(beforeDoc && documentIndex(beforeDoc), afterDoc && documentIndex(afterDoc), oldResource, newResource);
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
  const captureIdentity = input.identity;
  const limits: Limits = Object.freeze({ ...DEFAULT_PARSER_RESOURCE_LIMITS, ...input.resourceLimits });
  const nodeLimit = limits.maxXmlNodes;
  const files = Object.freeze(input.files.map(file => Object.freeze({ ...file })));
  if (new Set(files.map(file => file.path)).size !== files.length) throw new Error('Duplicate physical Git subjects.');
  const lifetime = new AbortController();
  const signal = input.signal ? AbortSignal.any([input.signal, lifetime.signal]) : lifetime.signal;
  let closed = false;
  const previous = await serial(() => revision(input.previous, `${captureIdentity}:previous`, limits, signal));
  const current = await serial(() => revision(input.current, `${captureIdentity}:current`, limits, signal));
  check(closed, signal);
  const summaries: BoundedPreviewSubject[] = [];
  let cached: BoundedPreviewDetail | undefined;
  let detailEpoch = 0;
  let selectedJob: AbortController | undefined;
  const subjects = new Map<string, { file: GitPreviewFileChange; source: BoundedPreviewSubject['source']; before: BoundedPreviewItem[]; after: BoundedPreviewItem[]; valid: boolean }>();

  async function load(item: BoundedPreviewItem, context: Revision, budget: { bytes: number; nodes: number }, activeSignal: AbortSignal): Promise<BoundedPreviewValue> {
    const selection = item.selection;
    if (!context.source || !context.index || selection.type === 'file' || selection.type === 'protected') return { item };
    const source = boundedSource(context.source, context.entries, budget, limits, activeSignal);
    // The bounded source above enforces what both sides share.
    const options = { signal: activeSignal, readConcurrency: 1, resourceLimits: limits };
    const loaded: BoundedPreviewValue = selection.type === 'declaration'
      ? { item, declaration: await loadExplodedPreviewDeclaration(source, context.index, selection.entry, options) }
      : selection.type === 'properties'
        ? { item, properties: await loadExplodedPreviewProperties(source, context.index, selection.entry, options) }
        : { item, routine: await loadExplodedPreviewRoutine(source, context.index, selection.entry.id, { ...options, comparisonSource: true }) };
    const result: BoundedPreviewValue = { ...loaded,
      ...(loaded.declaration ? { declaration: { ...loaded.declaration, diagnostics: jobDiagnostics(loaded.declaration.diagnostics, nodeLimit) } } : {}),
      ...(loaded.properties ? { properties: { ...loaded.properties, diagnostics: jobDiagnostics(loaded.properties.diagnostics, nodeLimit) } } : {}),
      ...(loaded.routine ? { routine: { ...loaded.routine, diagnostics: jobDiagnostics(loaded.routine.diagnostics, nodeLimit) } } : {}),
    };
    const failure = valueDiagnostics(result).find(issue => /LIMIT_EXCEEDED$/.test(issue.code));
    if (failure) throw new PreviewOperationError({ code: failure.code, message: failure.message, location: { path: failure.path } });
    objectBudget(nodeLimit)(result);
    return result;
  }

  async function detail(id: string, requestSignal?: AbortSignal, epoch = detailEpoch): Promise<BoundedPreviewDetail> {
    const selectionSignal = requestSignal ? AbortSignal.any([signal, requestSignal]) : signal;
    check(closed, selectionSignal);
    if (epoch !== detailEpoch) throw cancelled();
    if (cached?.id === id) return cached;
    cached = undefined;
    const subject = subjects.get(id);
    const selectedOld = previous.byId.get(id), selectedNew = current.byId.get(id);
    const selected = selectedOld ?? selectedNew;
    if (!subject && !selected) throw new Error('The selected entry does not belong to this captured comparison.');
    const key = selected && (selectedOld ? previous : current).keys.get(selected);
    const before = subject?.before ?? (key ? previous.byKey.get(key) ?? [] : selectedOld ? [selectedOld] : []);
    const after = subject?.after ?? (key ? current.byKey.get(key) ?? [] : selectedNew ? [selectedNew] : []);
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
    const budget = { bytes: 0, nodes: 0 }, job = new AbortController();
    selectedJob = job;
    const activeSignal = AbortSignal.any([selectionSignal, job.signal]);
    let activeRevision: BoundedPreviewDiagnostic['revision'] = 'shared';
    let unavailable = previous.state === 'unavailable' || current.state === 'unavailable' || subject?.valid === false
      || physicalSubjects.some(physical => physical.source === 'unavailable');
    const counterpartKnown = (revision: Revision, path: string) => revision.state === 'absent' || revision.state === 'present' && !revision.files.has(path);
    const used = new Set<BoundedPreviewItem>(), beforeItems = new Set(before), afterItems = new Set(after);
    const countObjects = objectBudget(nodeLimit);
    try {
      for (const item of [...before, ...after]) {
        check(closed, activeSignal);
        if (used.has(item)) continue;
        const old = beforeItems.has(item), context = old ? previous : current, other = old ? current : previous;
        const logical = context.keys.get(item), counterparts = logical && other.byKey.get(logical) || [];
        const opposite = counterparts.filter(candidate => (old ? afterItems : beforeItems).has(candidate));
        const ambiguous = !logical || context.byKey.get(logical)!.length !== 1 || opposite.length > 0 && counterparts.length > 1;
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
        countObjects(compared.entry);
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
      const before = valid ? [...previous.byPath.get(oldPath) ?? []] : [], after = valid ? [...current.byPath.get(file.path) ?? []] : [];
      const physical = (path: string, side: string): BoundedPreviewItem => ({ id: JSON.stringify([side, 'file', path]), kind: 'file', path,
        name: path.split('/').pop() ?? path, selection: { type: 'file' } });
      if (valid && !before.length && previous.files.has(oldPath)) before.push(physical(oldPath, 'previous'));
      if (valid && !after.length && current.files.has(file.path)) after.push(physical(file.path, 'current'));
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
