import type { ParseResult } from '../parsers/parser-interface';
import { encodedDataAttributeLookup } from '../parsers/l5x/l5x-encoded-data';
import { documentIndex, type DocumentIndex } from '../source-elements';
import type { NormalizedController, NormalizedRoutine, PlcDocument } from '../types';
import { compareControllers, type CompareRoutines } from './diffControllers';
import { diffRoutineHeader, withoutBody } from './diffRoutines';
import type { ChangeKind, L5XDiff, RoutineDiff } from './types';
import { compareRoutineSources, type RoutineResource } from './compareRoutineSources';
import { matchEntities } from './matching';
import { nativeComparisonView } from './nativeComparisonView';

/** Proven absence is distinct from read failure and from an unsuccessful present parse. */
export type ParsedDocumentRevision =
  | { state: 'present'; parseResult: ParseResult<PlcDocument> }
  | { state: 'absent' }
  | { state: 'unavailable'; reason: string };

export interface DocumentComparisonLimit {
  code: 'NORMALIZED_FIELDS_ONLY' | 'SOURCE_TEXT_ONLY' | 'PARTIAL_PARSE' |
    'UNAVAILABLE_REVISION' | 'PARSE_FAILED' | 'OPAQUE_EXPORT_TARGET' |
    'UNAVAILABLE_ROUTINE_CONTENT' | 'UNAVAILABLE_RESOURCE_CONTENT' | 'INCOMPLETE_FBD_MATCH' | 'INCONSISTENT_TASK_ASSIGNMENT' | 'AMBIGUOUS_CORRESPONDENCE';
  message: string;
  revision?: 'previous' | 'current';
  /** A location in this export, never a cross-revision identity. */
  sourcePath?: string;
}

export interface ParsedDocumentDiff {
  /** Omitted when either revision cannot supply a comparable normalized model. */
  typed?: L5XDiff;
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

/** Compare already-parsed normalized documents without reading or parsing source. */
export function diffParsedDocuments(
  oldRevision: ParsedDocumentRevision,
  newRevision: ParsedDocumentRevision,
): ParsedDocumentDiff {
  const limits: DocumentComparisonLimit[] = [
    { code: 'NORMALIZED_FIELDS_ONLY', message: 'Typed comparison covers supported normalized fields only. Trends, watch lists, configuration and preserved content may require Raw inspection.' },
  ];
  const unavailableRoutines = new Set<NormalizedRoutine>();
  const originals = new Map<object, object>();
  const original = <T extends object | undefined>(value: T): T => value && (originals.get(value) as T ?? value);
  const opaqueResources: Array<{ revision: 'previous' | 'current'; kind: string; name?: string; ownerKind: string; ownerName?: string }> = [];
  const hasOpaqueCounterpart = (kind: string, name: string, change: ChangeKind, ownerKind = 'controller', ownerName?: string) =>
    change !== 'modified' && opaqueResources.some(item => item.revision === (change === 'added' ? 'previous' : 'current') &&
      item.kind === kind && (!item.name || item.name === name) &&
      item.ownerKind === ownerKind && item.ownerName === ownerName);

  function controller(revision: ParsedDocumentRevision, side: 'previous' | 'current'): NormalizedController | undefined {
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
    const encodedAttributes = encodedDataAttributeLookup(document.sourceElements);
    const index = documentIndex(document);
    for (const encoded of document.encodedData) {
      const attributes = encodedAttributes(encoded);
      const owner = index.resourcesByPath().get(encoded.containerPath.slice(0, encoded.containerPath.lastIndexOf('/')))
        ?.find(resource => ['controller', 'program', 'aoi'].includes(resource.kind));
      const own = index.element(encoded.sourcePath);
      const knownForeign = own && /(^|:)EncodedData$/.test(own.name) && index.foreign(encoded.sourcePath);
      if (!knownForeign && !index.foreign(owner?.sourcePath)) opaqueResources.push({ revision: side, kind: attributes.EncodedType, name: attributes.Name,
        ...(owner?.kind === 'program' || owner?.kind === 'aoi'
          ? { ownerKind: owner.kind, ownerName: owner.data.name }
          : { ownerKind: owner?.kind === 'controller' ? 'controller' : 'unknown' }) });
      limits.push({ code: 'UNAVAILABLE_RESOURCE_CONTENT', revision: side, sourcePath: encoded.sourcePath,
        message: `Decoded comparison is unavailable for encoded ${attributes.EncodedType ?? 'content'} ${attributes.Name ?? ''}. Use Raw to inspect the payload.` });
    }
    // An opaque target has no decoded implementation to compare against another revision.
    const encodedPaths = new Set(document.encodedData.map(item => item.sourcePath));
    if (document.targetIds.some(id => encodedPaths.has(id))) {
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
    const protectedRoutines = new Set(document.fragments.filter(fragment => fragment.reason === 'protected')
      .map(fragment => fragment.path.match(/^(.*\/Routine\[\d+\])\//)?.[1]));
    for (const resource of document.resources) {
      if (resource.kind !== 'routine') continue;
      const routine = resource.data;
      if (protectedRoutines.has(resource.sourcePath) || !['RLL', 'ST', 'FBD'].includes(routine.type) ||
        (['RLL', 'ST'].includes(routine.type) && !textBodies.has(`${resource.sourcePath}/${routine.type}Content`)) ||
        (routine.type === 'ST' && routine.stContent === undefined) ||
        (routine.type === 'FBD' && routine.fbd === undefined)) {
        unavailableRoutines.add(routine);
        limits.push({ code: 'UNAVAILABLE_ROUTINE_CONTENT', revision: side,
          sourcePath: resource.sourcePath, message: `Structured body comparison is unavailable for routine ${routine.name}. Use Raw to inspect its source.` });
      }
    }
    const controllerResource = document.resources.find(resource => resource.kind === 'controller');
    if (!controllerResource) return undefined;
    if (index.resourceForeign(controllerResource)) {
      limits.push({ code: 'UNAVAILABLE_RESOURCE_CONTENT', revision: side, sourcePath: controllerResource.sourcePath,
        message: 'The captured controller is in a foreign XML namespace. Use Raw to inspect its source.' });
      return undefined;
    }
    const model = nativeComparisonView(index, controllerResource.data, originals);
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
  const oldDocument = oldRevision.state === 'present' ? oldRevision.parseResult.data : undefined;
  const newDocument = newRevision.state === 'present' ? newRevision.parseResult.data : undefined;
  const unavailableLimit = (revision: 'previous' | 'current', resource: RoutineResource | undefined, name: string, reason: string) => {
    if (limits.some(limit => limit.code === 'UNAVAILABLE_ROUTINE_CONTENT' && limit.revision === revision
      && limit.sourcePath === resource?.sourcePath)) return;
    limits.push({ code: 'UNAVAILABLE_ROUTINE_CONTENT', revision, sourcePath: resource?.sourcePath,
      message: `Structured body comparison is unavailable for routine ${name}. ${reason} Use Raw to inspect its source.` });
  };
  const oldIndex = oldDocument && documentIndex(oldDocument), newIndex = newDocument && documentIndex(newDocument);
  const routineResource = (index: DocumentIndex | undefined, owner: object | undefined, routine: NormalizedRoutine | undefined,
    kind: 'program' | 'aoi'): RoutineResource | undefined => {
    if (!index || !owner || !routine) return undefined;
    const owners = (index.resourcesByData.get(original(owner)) ?? []).filter(item => item.kind === kind);
    const resources = (index.resourcesByData.get(routine) ?? []).filter((item): item is RoutineResource =>
      item.kind === 'routine' && owners.length === 1 && item.ownerId === owners[0].id);
    return resources.length === 1 ? resources[0] : undefined;
  };
  /** Compare each routine once, by the source bodies that its document records. */
  const compareRoutines: CompareRoutines = (previous, current, owner, correspondence) => {
    const change = previous ? current ? 'modified' : 'removed' : 'added';
    if (hasOpaqueCounterpart(owner.kind === 'program' ? 'Program' : 'AddOnInstructionDefinition', owner.name, change)) return [];
    const { added, removed, matched } = matchEntities(previous?.routines ?? [], current?.routines ?? [],
      routine => routine.name, correspondence, 'routines', owner);
    const compare = (oldItem: NormalizedRoutine | undefined, newItem: NormalizedRoutine | undefined): RoutineDiff | undefined => {
      const header = diffRoutineHeader(oldItem, newItem), { name } = header;
      if (hasOpaqueCounterpart('Routine', name, header.kind, owner.kind, owner.name)) return undefined;
      const oldResource = routineResource(oldIndex, previous, oldItem, owner.kind);
      const newResource = routineResource(newIndex, current, newItem, owner.kind);
      if ((oldItem && !oldResource) || (newItem && !newResource)) {
        // A missing wrapper is unknown ownership, never a proven absent implementation.
        if (oldItem && !oldResource) unavailableLimit('previous', oldResource, name, 'Routine source ownership is unavailable.');
        if (newItem && !newResource) unavailableLimit('current', newResource, name, 'Routine source ownership is unavailable.');
        return withoutBody(header);
      }
      const compared = compareRoutineSources(oldIndex, newIndex, oldResource, newResource);
      if (compared.unpairedFBD) limits.push({ code: 'INCOMPLETE_FBD_MATCH',
        message: `Some FBD identities in routine ${name} could not be paired. Unpaired entries do not prove additions or removals.` });
      // Valid individual revisions can still lack reliable cross-revision correspondence.
      const pairOnly = !compared.failed?.length;
      if (!compared.available) for (const [revision, resource] of [['previous', oldResource], ['current', newResource]] as const) {
        if (resource && (pairOnly || compared.failed!.includes(revision))) unavailableLimit(revision, resource, name, pairOnly
          ? 'The source bodies in these revisions do not establish unique counterparts.' : compared.reason!);
      }
      return [oldItem, newItem].some(routine => routine && unavailableRoutines.has(routine)) ? withoutBody(header) : compared.diff;
    };
    return [...added.map(item => compare(undefined, item)), ...removed.map(item => compare(item, undefined)),
      ...matched.map(({ oldItem, newItem }) => compare(oldItem, newItem))].filter(diff => diff !== undefined);
  };
  const typed = oldController && newController ? compareControllers(oldController, newController, compareRoutines) : undefined;
  if (typed) {
    typed.controllerInfo.changes = typed.controllerInfo.changes.map(change => ({ ...change,
      oldValue: oldRevision.state === 'absent' ? undefined : change.oldValue,
      newValue: newRevision.state === 'absent' ? undefined : change.newValue }));
    typed.programs = typed.programs.filter(program => !hasOpaqueCounterpart('Program', program.name, program.kind))
      .map(program => ({ ...program,
        tagDiffs: program.tagDiffs.filter(tag => !hasOpaqueCounterpart('Tag', tag.name, tag.kind, 'program', program.name)) }))
      .filter(program => program.kind !== 'modified' || program.routineDiffs.length || program.tagDiffs.length ||
        program.localTagDiffs?.length || program.parameterDiffs?.length || program.propertyChanges?.length);
    typed.aois = typed.aois.filter(aoi => !hasOpaqueCounterpart('AddOnInstructionDefinition', aoi.name, aoi.kind));
    typed.tags = typed.tags.filter(item => !hasOpaqueCounterpart('Tag', item.name, item.kind));
    typed.dataTypes = typed.dataTypes.filter(item => !hasOpaqueCounterpart('DataType', item.name, item.kind));
    typed.modules = typed.modules.filter(item => !hasOpaqueCounterpart('Module', item.name, item.kind));
    typed.tasks = typed.tasks.filter(item => !hasOpaqueCounterpart('Task', item.name, item.kind));
    // Views select comparison evidence; returned records still point at the captured models.
    typed.programs = typed.programs.map(item => ({ ...item, oldProgram: original(item.oldProgram), newProgram: original(item.newProgram) }));
    typed.aois = typed.aois.map(item => ({ ...item, oldAOI: original(item.oldAOI), newAOI: original(item.newAOI) }));
    typed.dataTypes = typed.dataTypes.map(item => ({ ...item, oldDataType: original(item.oldDataType), newDataType: original(item.newDataType) }));
    if (typed.correspondence) typed.correspondence = typed.correspondence.map(issue => ({ ...issue,
      oldItems: issue.oldItems.map(original), newItems: issue.newItems.map(original) }));
    if (typed.correspondence?.length) limits.push({ code: 'AMBIGUOUS_CORRESPONDENCE',
      message: 'Some exported names do not establish unique counterparts. Unresolved occurrences remain separate and do not prove additions or removals.' });
  }
  return { typed, coverage: { typed: typed ? 'available' : 'unavailable', complete: false, limits } };
}
