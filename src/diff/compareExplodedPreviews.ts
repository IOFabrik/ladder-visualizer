import type { ExplodedPreviewRevision } from '../parsers/exploded-preview/open-exploded-preview';
import type { NormalizedRoutine, PlcResource } from '../types';
import { diffParsedDocuments, type ParsedDocumentDiff, type ParsedDocumentRevision } from './diffParsedDocuments';
import { diffPreviewFiles, type PreviewFileComparison } from './diffPreviewFiles';
import type { RoutineDiff } from './types';

export interface PreviewRoutineSide {
  readonly owner: Extract<PlcResource, { kind: 'program' | 'aoi' }>;
  readonly routine: Extract<PlcResource, { kind: 'routine' }>;
}
export interface AffectedPreviewRoutine {
  readonly diff: RoutineDiff;
  readonly previous?: PreviewRoutineSide;
  readonly current?: PreviewRoutineSide;
}
export interface ExplodedPreviewComparison extends Omit<PreviewFileComparison, 'previous' | 'current'>, ParsedDocumentDiff {
  readonly previous: ExplodedPreviewRevision;
  readonly current: ExplodedPreviewRevision;
  /** Existing diff owner traversal order; every side retains its original resource wrappers. */
  readonly affectedRoutines: readonly AffectedPreviewRoutine[];
}

/** Compose an explicit pair without reopening, parsing, hashing or inferring ACD identity. */
export function compareExplodedPreviews(previous: ExplodedPreviewRevision, current: ExplodedPreviewRevision): ExplodedPreviewComparison {
  const parsed = (revision: ExplodedPreviewRevision): ParsedDocumentRevision => revision.parseResult.success && revision.parseResult.data
    && !revision.availability.some(file => file.state === 'unavailable')
    ? { state: 'present', parseResult: revision.parseResult }
    : { state: 'unavailable', reason: revision.diagnostics.map(issue => `${issue.path}: ${issue.message}`).join('\n')
      || 'Structured data is unavailable for this preview revision.' };
  const comparison = diffParsedDocuments(parsed(previous), parsed(current));
  const files = diffPreviewFiles(previous, current);
  const index = (revision: ExplodedPreviewRevision) => {
    const resources = revision.parseResult.data?.resources ?? [];
    const byId = new Map(resources.map(resource => [resource.id, resource]));
    const routines = new Map<NormalizedRoutine, PreviewRoutineSide>();
    for (const resource of resources) {
      if (resource.kind !== 'routine') continue;
      const owner = byId.get(resource.ownerId ?? '');
      if (owner?.kind === 'program' || owner?.kind === 'aoi') routines.set(resource.data, Object.freeze({ owner, routine: resource }));
    }
    return routines;
  };
  const oldRoutines = index(previous), newRoutines = index(current);
  const affectedRoutines = [...comparison.typed?.programs ?? [], ...comparison.typed?.aois ?? []]
    .flatMap(owner => owner.routineDiffs ?? []).map(diff => {
      const old = diff.oldRoutine && oldRoutines.get(diff.oldRoutine), next = diff.newRoutine && newRoutines.get(diff.newRoutine);
      return Object.freeze({ diff, ...(old ? { previous: old } : {}), ...(next ? { current: next } : {}) });
    });
  const diagnostics = Object.freeze([
    ...previous.diagnostics.map(issue => Object.freeze({ ...issue, revision: 'previous' as const })),
    ...current.diagnostics.map(issue => Object.freeze({ ...issue, revision: 'current' as const })),
  ]);
  return Object.freeze({ ...files, ...comparison, previous, current, diagnostics, affectedRoutines: Object.freeze(affectedRoutines) });
}
