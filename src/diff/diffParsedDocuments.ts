import type { ParseResult } from '../parsers/parser-interface';
import { encodedDataAttributeLookup } from '../parsers/l5x/l5x-encoded-data';
import type { NormalizedController, NormalizedRoutine, NormalizedProgram, NormalizedAOI, PlcDocument } from '../types';
import { diffControllers, diffRoutines } from './diffControllers';
import type { ChangeKind, L5XDiff, RoutineDiff } from './types';
import { compareRoutineSources, indexRoutineSources, type RoutineResource, type RoutineSources } from './compareRoutineSources';
import { matchByKey } from './matching';
import { nativeComparisonView, sourceNamespaces } from './nativeComparisonView';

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
    const namespaces = sourceNamespaces(document);
    for (const encoded of document.encodedData) {
      const attributes = encodedAttributes(encoded);
      const owner = document.resources.find(resource => ['controller', 'program', 'aoi'].includes(resource.kind) &&
        encoded.containerPath.startsWith(`${resource.sourcePath}/`) &&
        !encoded.containerPath.slice(resource.sourcePath.length + 1).includes('/'));
      const own = namespaces.header(encoded.sourcePath);
      const knownForeign = own && /(^|:)EncodedData$/.test(own.name) && namespaces.foreign(encoded.sourcePath);
      if (!knownForeign && !namespaces.foreign(owner?.sourcePath)) opaqueResources.push({ revision: side, kind: attributes.EncodedType, name: attributes.Name,
        ...(owner?.kind === 'program' || owner?.kind === 'aoi'
          ? { ownerKind: owner.kind, ownerName: owner.data.name }
          : { ownerKind: owner?.kind === 'controller' ? 'controller' : 'unknown' }) });
      limits.push({ code: 'UNAVAILABLE_RESOURCE_CONTENT', revision: side, sourcePath: encoded.sourcePath,
        message: `Decoded comparison is unavailable for encoded ${attributes.EncodedType ?? 'content'} ${attributes.Name ?? ''}. Use Raw to inspect the payload.` });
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
    const protectedFragments = document.fragments.filter(fragment => fragment.reason === 'protected');
    for (const resource of document.resources) {
      if (resource.kind !== 'routine') continue;
      const routine = resource.data;
      const protectedBody = protectedFragments.some(fragment => fragment.path.startsWith(`${resource.sourcePath}/`));
      if (protectedBody || !['RLL', 'ST', 'FBD'].includes(routine.type) ||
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
    if (namespaces.resourceForeign(controllerResource)) {
      limits.push({ code: 'UNAVAILABLE_RESOURCE_CONTENT', revision: side, sourcePath: controllerResource.sourcePath,
        message: 'The captured controller is in a foreign XML namespace. Use Raw to inspect its source.' });
      return undefined;
    }
    const model = nativeComparisonView(document, controllerResource.data, namespaces, originals);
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
  const typed = oldController && newController ? diffControllers(oldController, newController) : undefined;
  if (typed) {
    const oldSources = oldDocument && indexRoutineSources(oldDocument), newSources = newDocument && indexRoutineSources(newDocument);
    typed.controllerInfo.changes = typed.controllerInfo.changes.map(change => ({ ...change,
      oldValue: oldRevision.state === 'absent' ? undefined : change.oldValue,
      newValue: newRevision.state === 'absent' ? undefined : change.newValue }));
    // Retain the matching limitation before strict source-body comparison removes uncertain edits.
    for (const routine of [...typed.programs, ...typed.aois].flatMap(owner => owner.routineDiffs ?? [])) {
      if (routine.fbdDiff && !routine.fbdDiff.complete) {
        limits.push({ code: 'INCOMPLETE_FBD_MATCH', message: `Some FBD identities in routine ${routine.name} could not be paired. Unpaired entries do not prove additions or removals.` });
      }
    }
    const headerOnly = (diff: RoutineDiff | undefined): RoutineDiff | undefined => {
      if (!diff) return undefined;
      if (diff.kind === 'modified' && !diff.propertyChanges?.length) return undefined;
      return { name: diff.name, kind: diff.kind, routineType: diff.routineType,
        oldRoutine: diff.oldRoutine, newRoutine: diff.newRoutine,
        propertyChanges: diff.propertyChanges, bodyComparison: 'unavailable' };
    };
    const pairs = <T extends { name: string }>(previous: T[], current: T[]) => {
      const matched = matchByKey(previous, current, item => item.name);
      return [
        ...matched.added.map(newItem => ({ oldItem: undefined, newItem })),
        ...matched.removed.map(oldItem => ({ oldItem, newItem: undefined })),
        ...matched.matched,
      ];
    };
    const sourceResource = (sources: RoutineSources | undefined, owner: NormalizedProgram | NormalizedAOI | undefined,
      routine: NormalizedRoutine | undefined, kind: 'program' | 'aoi'): RoutineResource | undefined => {
      if (!sources || !owner || !routine) return undefined;
      const owners = (sources.resourcesByData.get(original(owner)) ?? []).filter(item => item.kind === kind);
      if (owners.length !== 1) return undefined;
      const resources = (sources.resourcesByData.get(routine) ?? []).filter((item): item is RoutineResource =>
        item.kind === 'routine' && item.ownerId === owners[0].id);
      return resources.length === 1 ? resources[0] : undefined;
    };
    const unavailableLimit = (revision: 'previous' | 'current', resource: RoutineResource | undefined,
      name: string, reason: string) => {
      if (limits.some(limit => limit.code === 'UNAVAILABLE_ROUTINE_CONTENT' && limit.revision === revision
        && limit.sourcePath === resource?.sourcePath)) return;
      limits.push({ code: 'UNAVAILABLE_ROUTINE_CONTENT', revision, sourcePath: resource?.sourcePath,
        message: `Structured body comparison is unavailable for routine ${name}. ${reason} Use Raw to inspect its source.` });
    };
    const compareOwner = (previous: NormalizedProgram | NormalizedAOI | undefined,
      current: NormalizedProgram | NormalizedAOI | undefined, kind: 'program' | 'aoi'): RoutineDiff[] => {
      const owner = { kind, name: (current ?? previous)!.name };
      const changes: RoutineDiff[] = [];
      for (const pair of pairs(previous?.routines ?? [], current?.routines ?? [])) {
        const name = (pair.newItem ?? pair.oldItem)!.name;
        const change = pair.oldItem ? pair.newItem ? 'modified' : 'removed' : 'added';
        if (hasOpaqueCounterpart('Routine', name, change, kind, owner.name)) continue;
        const oldResource = sourceResource(oldSources, previous, pair.oldItem, kind);
        const newResource = sourceResource(newSources, current, pair.newItem, kind);
        let diff: RoutineDiff | undefined;
        if ((pair.oldItem && !oldResource) || (pair.newItem && !newResource)) {
          // A missing wrapper is unknown ownership, never a proven absent implementation.
          diff = headerOnly(diffRoutines(pair.oldItem ? [pair.oldItem] : [], pair.newItem ? [pair.newItem] : [], [], owner)[0]);
          if (pair.oldItem && !oldResource) unavailableLimit('previous', oldResource, name, 'Routine source ownership is unavailable.');
          if (pair.newItem && !newResource) unavailableLimit('current', newResource, name, 'Routine source ownership is unavailable.');
        } else {
          const compared = compareRoutineSources(oldSources, newSources, oldResource, newResource, owner);
          diff = compared.diff;
          if (!compared.available) {
            const sides = [
              [oldSources, oldResource, 'previous'], [newSources, newResource, 'current'],
            ] as const;
            const failedSides = sides.filter(([sources, resource]) => resource
              && !compareRoutineSources(sources, sources, resource, resource, owner).available);
            for (const [, resource, side] of failedSides)
              unavailableLimit(side, resource, name, compared.reason ?? 'Its source bodies cannot be paired.');
            // Valid individual revisions can still lack reliable cross-revision correspondence.
            if (!failedSides.length) for (const [, resource, side] of sides) {
              if (resource) unavailableLimit(side, resource, name,
                'The source bodies in these revisions do not establish unique counterparts.');
            }
          }
        }
        if ([pair.oldItem, pair.newItem].some(routine => routine && unavailableRoutines.has(routine))) diff = headerOnly(diff);
        if (diff) changes.push(diff);
      }
      return changes;
    };
    // Visit every established owner, even when flattened normalization produced no core diff.
    for (const pair of pairs(oldController!.programs, newController!.programs)) {
      const name = (pair.newItem ?? pair.oldItem)!.name;
      const kind = pair.oldItem ? pair.newItem ? 'modified' : 'removed' : 'added';
      if (hasOpaqueCounterpart('Program', name, kind)) continue;
      const routineDiffs = compareOwner(pair.oldItem, pair.newItem, 'program');
      const existing = typed.programs.find(item => item.oldProgram === pair.oldItem && item.newProgram === pair.newItem);
      if (existing) existing.routineDiffs = routineDiffs;
      else if (routineDiffs.length) typed.programs.push({ name, kind, routineDiffs, tagDiffs: [],
        oldProgram: pair.oldItem, newProgram: pair.newItem });
    }
    for (const pair of pairs(oldController!.aois, newController!.aois)) {
      const name = (pair.newItem ?? pair.oldItem)!.name;
      const kind = pair.oldItem ? pair.newItem ? 'modified' : 'removed' : 'added';
      if (hasOpaqueCounterpart('AddOnInstructionDefinition', name, kind)) continue;
      const routineDiffs = compareOwner(pair.oldItem, pair.newItem, 'aoi');
      const existing = typed.aois.find(item => item.oldAOI === pair.oldItem && item.newAOI === pair.newItem);
      if (existing) existing.routineDiffs = routineDiffs;
      else if (routineDiffs.length) typed.aois.push({ name, kind, routineDiffs,
        oldAOI: pair.oldItem, newAOI: pair.newItem });
    }
    typed.programs = typed.programs.filter(program => !hasOpaqueCounterpart('Program', program.name, program.kind))
      .map(program => ({ ...program,
        tagDiffs: program.tagDiffs.filter(tag => !hasOpaqueCounterpart('Tag', tag.name, tag.kind, 'program', program.name)) }))
      .filter(program => program.kind !== 'modified' || program.routineDiffs.length || program.tagDiffs.length ||
        program.localTagDiffs?.length || program.parameterDiffs?.length || program.propertyChanges?.length);
    typed.aois = typed.aois.filter(aoi => !hasOpaqueCounterpart('AddOnInstructionDefinition', aoi.name, aoi.kind))
      .filter(aoi => aoi.kind !== 'modified' || aoi.routineDiffs?.length || aoi.propertyChanges?.length ||
        aoi.parameterDiffs?.length || aoi.localTagDiffs?.length);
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
