import type { ExplodedPreviewRevision } from '../parsers/exploded-preview/open-exploded-preview';
import { canonicalPreviewPath, hasTrustedPreviewInventory } from '../parsers/exploded-preview/inventory';
import type { NormalizedRoutine, PlcResource } from '../types';
import { diffParsedDocuments, type ParsedDocumentDiff, type ParsedDocumentRevision, type DocumentComparisonLimit } from './diffParsedDocuments';
import type { PreviewFileDiagnostic, PreviewFileEvidence } from './diffPreviewFiles';
import type { CorrespondenceIssue, L5XDiff, RoutineDiff } from './types';
import { scopePreviewDiff, previewScopeIndex, type PreviewScopeIndex } from './scopePreviewDiff';
import { unknownPreviewCounterpart, unknownPreviewTaskCounterpart } from './preview-counterparts';
import { sourceNamespaces } from './nativeComparisonView';

/** Git transport supplies these records. Complete PLC inputs supply interpretation, never the subject list. */
export interface GitPreviewFileChange {
  readonly path: string;
  readonly oldPath?: string;
  readonly status: 'added' | 'removed' | 'modified' | 'renamed' | 'copied';
}
export interface PreviewRoutineSide {
  readonly owner: Extract<PlcResource, { kind: 'program' | 'aoi' }>;
  readonly routine: Extract<PlcResource, { kind: 'routine' }>;
}
export interface AffectedPreviewRoutine {
  readonly diff: RoutineDiff;
  readonly previous?: PreviewRoutineSide;
  readonly current?: PreviewRoutineSide;
}
export interface PreviewResourcePair {
  readonly state: 'matched' | 'added' | 'removed' | 'unavailable';
  readonly previous?: PlcResource;
  readonly current?: PlcResource;
}
export interface PreviewSubjectSide {
  readonly path: string;
  readonly evidence: PreviewFileEvidence;
  readonly owners: readonly PlcResource[];
}
export interface PreviewFileSubject extends ParsedDocumentDiff {
  readonly file: GitPreviewFileChange;
  readonly previous: PreviewSubjectSide;
  readonly current: PreviewSubjectSide;
  readonly source: { readonly status: 'identical' | 'different' | 'unavailable'; readonly fidelity: 'bytes' };
  readonly state: 'changed' | 'source-only' | 'unchanged' | 'unavailable';
  readonly entries: readonly PreviewResourcePair[];
  readonly routines: readonly AffectedPreviewRoutine[];
  /** Uncertain occurrences remain inspectable even when typed comparison is unavailable. */
  readonly correspondence: readonly CorrespondenceIssue[];
}
export interface ExplodedPreviewComparison {
  readonly previous: ExplodedPreviewRevision;
  readonly current: ExplodedPreviewRevision;
  readonly subjects: readonly PreviewFileSubject[];
  readonly metadataFiles: readonly GitPreviewFileChange[];
  readonly diagnostics: readonly PreviewFileDiagnostic[];
}
const metadata = (path: string) => path.toUpperCase() === 'MANIFEST.JSON' || path.split('/').pop()?.toUpperCase() === '.GITATTRIBUTES';
const hasChanges = (diff: L5XDiff | undefined): boolean => !!diff && !!(diff.controllerInfo.changes.length
  || diff.tasks?.length || diff.programs.length || diff.tags.length || diff.dataTypes.length || diff.aois.length || diff.modules.length);
const parsed = (revision: ExplodedPreviewRevision): ParsedDocumentRevision => revision.parseResult.success && revision.parseResult.data
  ? { state: 'present', parseResult: revision.parseResult }
  : { state: 'unavailable', reason: revision.diagnostics.map(issue => `${issue.path}: ${issue.message}`).join('\n')
    || 'Structured data is unavailable for this preview revision.' };

function side(revision: ExplodedPreviewRevision, path: string, index: PreviewScopeIndex): { value: PreviewSubjectSide; bytes?: Uint8Array } {
  const entry = revision.entries.find(entry => entry.path === path), bytes = revision.readRaw(path);
  const declared = revision.integrity.manifest?.files.some(entry => entry.path === path);
  const evidence: PreviewFileEvidence = bytes !== undefined ? { state: 'captured', sizeBytes: bytes.byteLength }
    : entry ? { state: 'unreadable' } : declared ? { state: 'missing' }
      : { state: hasTrustedPreviewInventory(revision.integrity) ? 'absent' : 'unknown' };
  const owners = revision.ownersOf(path).map(resource => index.bySource.get(resource.sourcePath) ?? resource);
  return { value: Object.freeze({ path, evidence: Object.freeze(evidence), owners: Object.freeze(owners) }), bytes };
}

function resourcePairs(previous: PreviewScopeIndex, current: PreviewScopeIndex,
  previousForeign: (resource: PlcResource) => boolean, currentForeign: (resource: PlcResource) => boolean,
): (oldOwners: readonly PlcResource[], newOwners: readonly PlcResource[]) => PreviewResourcePair[] {
  const key = (index: PreviewScopeIndex, resource: PlcResource): string | undefined => {
    if (resource.kind === 'rung' || (index === previous ? previousForeign : currentForeign)(resource)) return undefined;
    if (resource.kind === 'controller') return 'controller';
    if (!resource.data.name) return undefined;
    const owner = resource.ownerId && index.byId.get(resource.ownerId);
    const parent = owner && key(index, owner);
    return parent ? JSON.stringify([parent, resource.kind, resource.data.name]) : undefined;
  };
  const group = (index: PreviewScopeIndex) => {
    const groups = new Map<string, PlcResource[]>();
    for (const resource of index.resources) {
      if (resource.kind === 'rung') continue;
      const identity = key(index, resource);
      if (identity) {
        const entries = groups.get(identity) ?? [];
        entries.push(resource); groups.set(identity, entries);
      }
    }
    return groups;
  };
  const oldGroups = group(previous), newGroups = group(current);
  const uncertainOwner = (index: PreviewScopeIndex, resource: PlcResource): boolean => {
    const owner = resource.ownerId && index.byId.get(resource.ownerId);
    if (!owner) return false;
    const identity = key(index, owner);
    return !identity || (oldGroups.get(identity)?.length ?? 0) > 1 || (newGroups.get(identity)?.length ?? 0) > 1 || uncertainOwner(index, owner);
  };
  return (oldOwners, newOwners) => {
    const result: PreviewResourcePair[] = [], emitted = new Set<PlcResource>();
    const visit = (resource: PlcResource, revision: 'previous' | 'current') => {
      if (resource.kind === 'rung' || emitted.has(resource)) return;
      const index = revision === 'previous' ? previous : current, identity = key(index, resource);
      const old = identity ? oldGroups.get(identity) ?? [] : [], next = identity ? newGroups.get(identity) ?? [] : [];
      const uncertain = !identity || old.length > 1 || next.length > 1 || uncertainOwner(index, resource);
      if (uncertain) {
        result.push(Object.freeze({ state: 'unavailable', [revision]: resource })); emitted.add(resource);
      } else {
        const prior = old[0], following = next[0];
        result.push(Object.freeze({ state: prior && following ? 'matched' : prior ? 'removed' : 'added',
          ...(prior ? { previous: prior } : {}), ...(following ? { current: following } : {}) }));
        if (prior) emitted.add(prior); if (following) emitted.add(following);
      }
    };
    oldOwners.forEach(resource => visit(resource, 'previous'));
    newOwners.forEach(resource => visit(resource, 'current'));
    return result;
  };
}

function routineIndex(revision: ExplodedPreviewRevision): Map<NormalizedRoutine, PreviewRoutineSide> {
  const resources = revision.parseResult.data?.resources ?? [], byId = new Map(resources.map(resource => [resource.id, resource]));
  const routines = new Map<NormalizedRoutine, PreviewRoutineSide>();
  for (const resource of resources) {
    if (resource.kind !== 'routine') continue;
    const owner = byId.get(resource.ownerId ?? '');
    if (owner?.kind === 'program' || owner?.kind === 'aoi') routines.set(resource.data, Object.freeze({ owner, routine: resource }));
  }
  return routines;
}

function ancestors(index: PreviewScopeIndex, resource: PlcResource | undefined): PlcResource[] {
  const result: PlcResource[] = [], visited = new Set<PlcResource>();
  for (let current = resource; current && !visited.has(current); current = current.ownerId ? index.byId.get(current.ownerId) : undefined) {
    visited.add(current); result.push(current);
  }
  return result;
}

/** Eager comparison over an explicit captured pair and Git's ordered physical file subjects. No I/O occurs here. */
export function compareExplodedPreviews(previous: ExplodedPreviewRevision, current: ExplodedPreviewRevision,
  files: readonly GitPreviewFileChange[]): ExplodedPreviewComparison {
  const comparison = diffParsedDocuments(parsed(previous), parsed(current));
  const uncertainPrevious = new Set<unknown>(comparison.typed?.correspondence?.flatMap(issue => issue.oldItems) ?? []);
  const uncertainCurrent = new Set<unknown>(comparison.typed?.correspondence?.flatMap(issue => issue.newItems) ?? []);
  const oldIndex = previewScopeIndex(previous), newIndex = previewScopeIndex(current);
  const previousNamespaces = previous.parseResult.data && sourceNamespaces(previous.parseResult.data);
  const currentNamespaces = current.parseResult.data && sourceNamespaces(current.parseResult.data);
  const pairs = resourcePairs(oldIndex, newIndex,
    resource => previousNamespaces?.resourceForeign(resource) ?? false,
    resource => currentNamespaces?.resourceForeign(resource) ?? false);
  const oldRoutines = routineIndex(previous), newRoutines = routineIndex(current);
  const metadataFiles: GitPreviewFileChange[] = [];
  const subjects: PreviewFileSubject[] = [];
  for (const file of files) {
    if (metadata(file.path)) { metadataFiles.push(Object.freeze({ ...file })); continue; }
    const oldPath = file.oldPath ?? file.path, newPath = file.path;
    const valid = canonicalPreviewPath(oldPath) === oldPath && canonicalPreviewPath(newPath) === newPath
      && (!['renamed', 'copied'].includes(file.status) || file.oldPath !== undefined);
    const old = side(previous, oldPath, oldIndex), next = side(current, newPath, newIndex);
    const blocked = new Set<unknown>();
    const entries = pairs(old.value.owners, next.value.owners).map(entry => {
      const oldAncestors = ancestors(oldIndex, entry.previous), newAncestors = ancestors(newIndex, entry.current);
      const uncertainOwner = oldAncestors.some(resource => uncertainPrevious.has(resource.data))
        || newAncestors.some(resource => uncertainCurrent.has(resource.data));
      const unknown = !comparison.typed || uncertainOwner
        || entry.state === 'added' && entry.current && unknownPreviewCounterpart(previous, current, entry.current)
        || entry.state === 'removed' && entry.previous && unknownPreviewCounterpart(current, previous, entry.previous);
      if (!unknown && entry.state !== 'unavailable') return entry;
      for (const resource of oldAncestors) if (uncertainPrevious.has(resource.data)) blocked.add(resource.data);
      for (const resource of newAncestors) if (uncertainCurrent.has(resource.data)) blocked.add(resource.data);
      if (entry.previous) blocked.add(entry.previous.data); if (entry.current) blocked.add(entry.current.data);
      return unknown ? Object.freeze({ ...entry, state: 'unavailable' as const }) : entry;
    });
    const limits: DocumentComparisonLimit[] = [...comparison.coverage.limits];
    const unavailable = !valid || [old.value.evidence, next.value.evidence].some(evidence => !['captured', 'absent'].includes(evidence.state))
      || old.value.evidence.state === 'captured' && previous.availability.find(entry => entry.path === oldPath)?.state === 'unavailable'
      || next.value.evidence.state === 'captured' && current.availability.find(entry => entry.path === newPath)?.state === 'unavailable';
    let typed = !unavailable && comparison.typed ? scopePreviewDiff(comparison.typed, oldIndex, newIndex, oldPath, newPath, blocked) : undefined;
    const correspondence = Object.freeze((typed?.correspondence ?? []).map(issue => Object.freeze({ ...issue,
      oldItems: Object.freeze([...issue.oldItems]), newItems: Object.freeze([...issue.newItems]) })));
    const unknownTask = typed?.tasks?.some(task => task.kind === 'added' && unknownPreviewTaskCounterpart(previous, task.newTask!.name)
      || task.kind === 'removed' && unknownPreviewTaskCounterpart(current, task.oldTask!.name));
    const ambiguous = entries.some(entry => entry.state === 'unavailable') || !!correspondence.length;
    const unavailableBody = limits.some(limit => limit.code === 'UNAVAILABLE_ROUTINE_CONTENT' && limit.sourcePath
      && (limit.revision !== 'current' && old.value.owners.some(resource => resource.sourcePath === limit.sourcePath)
        || limit.revision !== 'previous' && next.value.owners.some(resource => resource.sourcePath === limit.sourcePath)));
    if (ambiguous) limits.push({ code: 'AMBIGUOUS_CORRESPONDENCE', message: 'Some source entries do not establish unique counterparts. Every occurrence remains inspectable. Use Raw for uncertain entries.' });
    const unresolved = unavailable || unknownTask || (ambiguous || unavailableBody) && !hasChanges(typed);
    if (unresolved) {
      typed = undefined;
      limits.push({ code: 'UNAVAILABLE_RESOURCE_CONTENT', message: valid
        ? 'This physical file cannot supply a reliable comparison in the captured project context. Readable originals remain inspectable.'
        : 'The Git file record has an unsafe path or lacks the original path required for its status.' });
    }
    const routines = [...typed?.programs ?? [], ...typed?.aois ?? []].flatMap(owner => owner.routineDiffs ?? []).map(diff => {
      const old = diff.oldRoutine && oldRoutines.get(diff.oldRoutine), next = diff.newRoutine && newRoutines.get(diff.newRoutine);
      return Object.freeze({ diff, ...(old ? { previous: old } : {}), ...(next ? { current: next } : {}) });
    });
    const known = [old.value.evidence, next.value.evidence].every(evidence => ['captured', 'absent'].includes(evidence.state));
    const equal = old.bytes !== undefined && next.bytes !== undefined
      ? old.bytes.byteLength === next.bytes.byteLength && old.bytes.every((byte, index) => byte === next.bytes![index])
      : old.value.evidence.state === 'absent' && next.value.evidence.state === 'absent';
    const source = Object.freeze({ status: !known ? 'unavailable' as const : equal ? 'identical' as const : 'different' as const, fidelity: 'bytes' as const });
    const state = !typed ? 'unavailable' : hasChanges(typed) ? 'changed' : source.status === 'different' || oldPath !== newPath ? 'source-only' : 'unchanged';
    subjects.push(Object.freeze({ file: Object.freeze({ ...file }), previous: old.value, current: next.value, source, state,
      typed, coverage: { typed: typed ? 'available' as const : 'unavailable' as const, complete: false as const, limits }, entries: Object.freeze(entries), routines: Object.freeze(routines), correspondence }));
  }
  const diagnostics = Object.freeze([...previous.diagnostics.map(issue => Object.freeze({ ...issue, revision: 'previous' as const })),
    ...current.diagnostics.map(issue => Object.freeze({ ...issue, revision: 'current' as const }))]);
  return Object.freeze({ previous, current, subjects: Object.freeze(subjects), metadataFiles: Object.freeze(metadataFiles), diagnostics });
}
