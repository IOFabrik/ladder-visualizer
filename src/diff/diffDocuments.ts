import { parseDocumentString, type ParseOptions, type ParseResult } from '../parsers';
import type { NormalizedController, NormalizedRoutine, PlcDocument } from '../types';
import { diffControllers, summarizeDiff } from './diffControllers';
import type { ChangeKind, L5XDiff, RoutineDiff } from './types';

/** Absence must be established by the file loader, never inferred from a read failure. */
export type DocumentRevisionInput =
  | { state: 'present'; source: string }
  | { state: 'absent' }
  | { state: 'unavailable'; reason: string };

/** Parsing happens here so a result cannot accidentally describe another revision's text. */
export type DocumentRevision =
  | { state: 'present'; source: string; parseResult: ParseResult<PlcDocument> }
  | Exclude<DocumentRevisionInput, { state: 'present' }>;

export interface DocumentComparisonLimit {
  code: 'NORMALIZED_FIELDS_ONLY' | 'SOURCE_TEXT_ONLY' | 'PARTIAL_PARSE' |
    'UNAVAILABLE_REVISION' | 'PARSE_FAILED' | 'OPAQUE_EXPORT_TARGET' |
    'UNAVAILABLE_ROUTINE_CONTENT' | 'UNAVAILABLE_RESOURCE_CONTENT' | 'INCOMPLETE_FBD_MATCH' | 'INCONSISTENT_TASK_ASSIGNMENT';
  message: string;
  revision?: 'previous' | 'current';
  /** A location in this export, never a cross-revision identity. */
  sourcePath?: string;
}

export interface DocumentDiff {
  oldRevision: DocumentRevision;
  newRevision: DocumentRevision;
  /** Omitted when either revision cannot supply a comparable normalized model. */
  typed?: L5XDiff;
  source: {
    status: 'identical' | 'different' | 'unavailable';
    fidelity: 'decoded-text';
  };
  coverage: {
    typed: 'available' | 'unavailable';
    /** No result certifies whole-project equivalence or Studio importability. */
    complete: false;
    limits: DocumentComparisonLimit[];
  };
}

const absentController: NormalizedController = {
  name: '', programs: [], tags: [], dataTypes: [], aois: [], modules: [],
  tasks: [], trends: [], quickWatchLists: [],
};

/**
 * Compare supported normalized fields and independently compare exact decoded L5X text.
 * Whitespace, line endings, comments, CDATA and attribute order remain significant.
 * Source differences never add typed changes or establish additional untyped edits.
 */
export function diffDocuments(
  oldInput: DocumentRevisionInput,
  newInput: DocumentRevisionInput,
  options?: ParseOptions,
): DocumentDiff {
  const resolve = (input: DocumentRevisionInput): DocumentRevision => input.state === 'present'
    ? { ...input, parseResult: parseDocumentString(input.source, 'l5x', options) }
    : input;
  const oldRevision = resolve(oldInput);
  const newRevision = resolve(newInput);
  const limits: DocumentComparisonLimit[] = [
    { code: 'NORMALIZED_FIELDS_ONLY', message: 'Typed comparison covers supported normalized fields only. Trends, watch lists, configuration and preserved content may require Raw inspection.' },
    { code: 'SOURCE_TEXT_ONLY', message: 'Original source comparison preserves decoded text. It does not compare bytes, decode protected content or certify project equivalence.' },
  ];
  const unavailableRoutines = new Set<NormalizedRoutine>();
  const opaqueResources: Array<{ revision: 'previous' | 'current'; kind: string; name?: string; ownerKind: string; ownerName?: string }> = [];
  const hasOpaqueCounterpart = (kind: string, name: string, change: ChangeKind, ownerKind = 'controller', ownerName?: string) =>
    change !== 'modified' && opaqueResources.some(item => item.revision === (change === 'added' ? 'previous' : 'current') &&
      item.kind === kind && (!item.name || item.name === name) &&
      item.ownerKind === ownerKind && item.ownerName === ownerName);

  function controller(revision: DocumentRevision, side: 'previous' | 'current'): NormalizedController | undefined {
    if (revision.state === 'absent') return absentController;
    if (revision.state === 'unavailable') {
      limits.push({ code: 'UNAVAILABLE_REVISION', revision: side, message: revision.reason });
      return undefined;
    }
    const { parseResult } = revision;
    if (!parseResult.success || !parseResult.data) {
      limits.push({ code: 'PARSE_FAILED', revision: side, message: 'Structured comparison is unavailable because this revision could not be parsed. Original source remains inspectable.' });
      return undefined;
    }
    const document = parseResult.data;
    if (parseResult.status === 'partial') {
      limits.push({ code: 'PARTIAL_PARSE', revision: side, message: 'This revision is partially normalized. Parsing status does not establish comparison coverage.' });
    }
    for (const encoded of document.encodedData) {
      const owner = document.resources.find(resource => ['controller', 'program', 'aoi'].includes(resource.kind) &&
        encoded.containerPath.startsWith(`${resource.sourcePath}/`) &&
        !encoded.containerPath.slice(resource.sourcePath.length + 1).includes('/'));
      opaqueResources.push({ revision: side, kind: encoded.attributes.EncodedType, name: encoded.attributes.Name,
        ...(owner?.kind === 'program' || owner?.kind === 'aoi'
          ? { ownerKind: owner.kind, ownerName: owner.data.name }
          : { ownerKind: owner?.kind === 'controller' ? 'controller' : 'unknown' }) });
      limits.push({ code: 'UNAVAILABLE_RESOURCE_CONTENT', revision: side, sourcePath: encoded.sourcePath,
        message: `Decoded comparison is unavailable for encoded ${encoded.attributes.EncodedType ?? 'content'} ${encoded.attributes.Name ?? ''}. Use Raw to inspect the payload.` });
    }
    // An opaque target has no decoded implementation to compare against another revision.
    if (document.targetIds.some(id => document.encodedData.some(item => item.sourcePath === id))) {
      limits.push({ code: 'OPAQUE_EXPORT_TARGET', revision: side, message: 'The export target is encoded. Use Raw to inspect its original payload.' });
      return undefined;
    }
    // RLL/ST normalization uses [] for both omitted and explicitly empty bodies.
    // Source accounting retains even empty elements, so it can distinguish them.
    const textBodies = new Set<string>();
    for (const path of [
      ...document.mappings.map(mapping => mapping.sourcePath),
      ...document.fragments.map(fragment => fragment.path),
    ]) {
      const body = path.match(/^(.*\/Routine\[\d+\]\/(?:RLL|ST)Content)\[\d+\](?:\/|$)/);
      if (body) textBodies.add(body[1]);
    }
    for (const resource of document.resources) {
      if (resource.kind !== 'routine') continue;
      const routine = resource.data;
      const protectedBody = document.fragments.some(fragment =>
        fragment.reason === 'protected' && fragment.path.startsWith(`${resource.sourcePath}/`));
      if (protectedBody || !['RLL', 'ST', 'FBD'].includes(routine.type) ||
        (['RLL', 'ST'].includes(routine.type) && !textBodies.has(`${resource.sourcePath}/${routine.type}Content`)) ||
        (routine.type === 'ST' && routine.stContent === undefined) ||
        (routine.type === 'FBD' && routine.fbd === undefined)) {
        unavailableRoutines.add(routine);
        limits.push({ code: 'UNAVAILABLE_ROUTINE_CONTENT', revision: side,
          sourcePath: resource.sourcePath, message: `Structured body comparison is unavailable for routine ${routine.name}. Use Raw to inspect its source.` });
      }
    }
    const model = document.resources.find(resource => resource.kind === 'controller')?.data;
    if (!model) return undefined;
    for (const program of model.programs) {
      if (program.executingTaskName === undefined || model.tasks.length === 0) continue;
      const assignments = model.tasks.flatMap(task => task.scheduledProgramNames
        .filter(name => name === program.name).map(() => task.name));
      if (assignments.length !== 1 || assignments[0] !== program.executingTaskName ||
        model.programs.filter(item => item.name === program.name).length !== 1 ||
        model.tasks.filter(task => task.name === program.executingTaskName).length !== 1) {
        limits.push({ code: 'INCONSISTENT_TASK_ASSIGNMENT', revision: side,
          message: `Program ${program.name} declares task ${program.executingTaskName}; its exported schedule does not uniquely agree.` });
      }
    }
    return model;
  }

  const oldController = controller(oldRevision, 'previous');
  const newController = controller(newRevision, 'current');
  let typed = oldController && newController ? diffControllers(oldController, newController) : undefined;
  if (typed) {
    typed.controllerInfo.changes = typed.controllerInfo.changes.map(change => ({ ...change,
      oldValue: oldRevision.state === 'absent' ? undefined : change.oldValue,
      newValue: newRevision.state === 'absent' ? undefined : change.newValue }));
    // Keep header/property edits and original objects, but never turn an opaque body into removals.
    const restrictRoutine = (diff: RoutineDiff, ownerKind: string, ownerName: string): RoutineDiff | undefined => {
      if (hasOpaqueCounterpart('Routine', diff.name, diff.kind, ownerKind, ownerName)) return undefined;
      if (![diff.oldRoutine, diff.newRoutine].some(routine => routine && unavailableRoutines.has(routine))) return diff;
      if (diff.kind === 'modified' && !diff.propertyChanges?.length) return undefined;
      return { name: diff.name, kind: diff.kind, routineType: diff.routineType,
        oldRoutine: diff.oldRoutine, newRoutine: diff.newRoutine,
        propertyChanges: diff.propertyChanges, bodyComparison: 'unavailable' };
    };
    const restrictRoutines = (diffs: RoutineDiff[], ownerKind: string, ownerName: string) => diffs
      .map(diff => restrictRoutine(diff, ownerKind, ownerName)).filter((diff): diff is RoutineDiff => diff !== undefined);
    typed.programs = typed.programs.filter(program => !hasOpaqueCounterpart('Program', program.name, program.kind))
      .map(program => ({ ...program, routineDiffs: restrictRoutines(program.routineDiffs, 'program', program.name),
        tagDiffs: program.tagDiffs.filter(tag => !hasOpaqueCounterpart('Tag', tag.name, tag.kind, 'program', program.name)) }))
      .filter(program => program.kind !== 'modified' || program.routineDiffs.length || program.tagDiffs.length ||
        program.localTagDiffs?.length || program.parameterDiffs?.length || program.propertyChanges?.length);
    typed.aois = typed.aois.filter(aoi => !hasOpaqueCounterpart('AddOnInstructionDefinition', aoi.name, aoi.kind))
      .map(aoi => ({ ...aoi, routineDiffs: restrictRoutines(aoi.routineDiffs ?? [], 'aoi', aoi.name) }))
      .filter(aoi => aoi.kind !== 'modified' || aoi.routineDiffs?.length || aoi.propertyChanges?.length ||
        Object.values(aoi.parameterSummary ?? {}).some(Boolean) || Object.values(aoi.localTagSummary ?? {}).some(Boolean));
    typed.tags = typed.tags.filter(item => !hasOpaqueCounterpart('Tag', item.name, item.kind));
    typed.dataTypes = typed.dataTypes.filter(item => !hasOpaqueCounterpart('DataType', item.name, item.kind));
    typed.modules = typed.modules.filter(item => !hasOpaqueCounterpart('Module', item.name, item.kind));
    typed = { ...typed, summary: summarizeDiff(typed) };
    for (const routine of [...typed.programs, ...typed.aois].flatMap(owner => owner.routineDiffs ?? [])) {
      if (routine.fbdDiff && !routine.fbdDiff.complete) {
        limits.push({ code: 'INCOMPLETE_FBD_MATCH', message: `Some FBD identities in routine ${routine.name} could not be paired. Unpaired entries do not prove additions or removals.` });
      }
    }
  }
  const status = oldRevision.state === 'unavailable' || newRevision.state === 'unavailable'
    ? 'unavailable'
    : oldRevision.state === 'absent' || newRevision.state === 'absent'
      ? oldRevision.state === newRevision.state ? 'identical' : 'different'
      : oldRevision.source === newRevision.source ? 'identical' : 'different';
  return { oldRevision, newRevision, typed, source: { status, fidelity: 'decoded-text' },
    coverage: { typed: typed ? 'available' : 'unavailable', complete: false, limits } };
}
