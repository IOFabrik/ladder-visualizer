/**
 * diffControllers — Core diff engine for NormalizedController instances.
 *
 * Compares two controllers and produces a structured L5XDiff describing
 * every change at each domain level (tasks, programs, parameters, routines, rungs, tags,
 * data types, AOIs, modules).
 *
 * Matching strategy:
 *   - Programs → name
 *   - Program parameters → name within their owning program
 *   - Tasks → name; scheduled program order is significant
 *   - Routines → name (within their program)
 *   - Rungs → unchanged sequence anchors, then relative position
 *   - Tags → name
 *   - Data types → name
 *   - Data type members → name
 *   - AOIs → name
 *   - Modules → name; generated positions cannot establish missing identity
 */

import type {
  NormalizedController,
  NormalizedControllerProperties,
  NormalizedProgram,
  NormalizedProgramParameter,
  NormalizedTask,
  NormalizedRoutine,
  NormalizedRung,
  NormalizedTag,
  NormalizedProgramLocalTag,
  NormalizedDataType,
  NormalizedDataTypeMember,
  NormalizedAOI,
  AOIParameter,
  AOILocalTag,
  NormalizedModule,
  STLine,
} from '../types';

import type {
  L5XDiff,
  ControllerInfoDiff,
  ProgramDiff,
  ParameterDiff,
  RoutineDiff,
  RungDiff,
  STDiff,
  TagDiff,
  ProgramLocalTagDiff,
  DataTypeDiff,
  DataTypeMemberDiff,
  AOIDiff,
  AOIParameterDiff,
  AOILocalTagDiff,
  ModuleDiff,
  CorrespondenceIssue,
} from './types';

import { diffFBD } from './diffFBD';
import { diffTasks } from './diffTasks';
import { alignSequence as alignRungSequence, exactSequenceAnchors as exactRungAnchors } from './sequence-alignment';

import { matchByKey, diffProperties, valuesEqual } from './matching';

type CorrespondenceItem = CorrespondenceIssue['oldItems'][number];

function matchEntities<T extends CorrespondenceItem>(
  oldItems: T[], newItems: T[], keyFn: (item: T) => string,
  correspondence: CorrespondenceIssue[], collection: string, owner?: CorrespondenceIssue['owner'],
) {
  const result = matchByKey(oldItems, newItems, keyFn);
  for (const group of result.uncertain) correspondence.push({
    collection, ...(owner ? { owner } : {}), ...group,
  });
  return result;
}

/** Order requires the same raw name set and unique case-insensitive identities. */
export function declarationOrder(oldItems: readonly { name: string }[], newItems: readonly { name: string }[], property: string) {
  const oldNames = oldItems.map(item => item.name), newNames = newItems.map(item => item.name);
  const newKeys = new Set(newNames);
  if (oldNames.length !== newNames.length || oldNames.some(name => !name) || newNames.some(name => !name)
    || new Set(oldNames.map(name => name.toUpperCase())).size !== oldNames.length
    || new Set(newNames.map(name => name.toUpperCase())).size !== newNames.length
    || oldNames.some(name => !newKeys.has(name)) || valuesEqual(oldNames, newNames)) return [];
  return [{ property, oldValue: oldNames, newValue: newNames }];
}

// ============================================================================
// Main Entry Point
// ============================================================================

/**
 * Compare two NormalizedController instances and produce a structured diff.
 *
 * @param oldController - The "before" state (e.g., previous commit).
 * @param newController - The "after" state (e.g., current working tree).
 * Compares supported normalized fields only. Preserved XML is outside this API;
 * use diffDocuments to retain independent original-source status and coverage.
 * @returns Supported change records, not whole-project equivalence.
 */
export function diffControllers(
  oldController: NormalizedController,
  newController: NormalizedController,
): L5XDiff {
  const correspondence: CorrespondenceIssue[] = [];
  const controllerInfo = diffControllerInfo(oldController, newController);
  const tasks = diffTasks(oldController.tasks ?? [], newController.tasks ?? [], correspondence);
  const programs = diffPrograms(
    oldController.programs, newController.programs,
    oldController.tasks ?? [], newController.tasks ?? [], correspondence,
  );
  const tags = diffTags(oldController.tags, newController.tags, correspondence);
  const dataTypes = diffDataTypes(oldController.dataTypes, newController.dataTypes, correspondence);
  const aois = diffAOIs(oldController.aois, newController.aois, correspondence);
  const modules = diffModules(oldController.modules, newController.modules, correspondence);

  return {
    controllerInfo,
    programs,
    tasks,
    tags,
    dataTypes,
    aois,
    modules,
    ...(correspondence.length ? { correspondence } : {}),
  };
}

// ============================================================================
// Controller Info
// ============================================================================

const CONTROLLER_PROPS = [
  'name', 'description', 'serialNumber', 'commPath', 'processorType',
  'createdDate', 'modifiedDate', 'vendor', 'sourceFormat',
];

export function diffControllerInfo(
  oldCtrl: NormalizedControllerProperties | undefined,
  newCtrl: NormalizedControllerProperties | undefined,
): ControllerInfoDiff {
  const changes = diffProperties(
    (oldCtrl ?? {}) as Record<string, unknown>,
    (newCtrl ?? {}) as Record<string, unknown>,
    CONTROLLER_PROPS,
  );
  return { changes };
}

// ============================================================================
// Programs
// ============================================================================

const PROGRAM_PROPS = [
  'uid', 'parentUid', 'useAsFolder', 'programType', 'description',
  'mainRoutineName', 'preStateRoutineName', 'faultRoutineName', 'executingTaskName',
  'testEdits', 'verified', 'editsExist', 'disabled', 'initialStepIndex', 'initialState',
  'completeStateIfNotImplemented', 'lossOfCommunicationCommand', 'externalRequestAction',
  'equipmentId', 'recipePhaseNames', 'lastScanTime', 'maxScanTime',
  'synchronizeRedundancyDataAfterExecution',
];

const PROGRAM_PARAMETER_PROPS = [
  'uid', 'parentUid', 'dataTypeUid', 'tagType', 'dataType', 'usage', 'dimensions',
  'radix', 'required', 'visible', 'constant', 'externalAccess', 'verified',
  'description', 'comments', 'defaultData',
];

/** Only an unambiguous, matching declaration is context for its task schedule. */
export function taskOwnsProgramDeclaration(
  program: Pick<NormalizedProgram, 'name' | 'executingTaskName'>,
  programs: readonly Pick<NormalizedProgram, 'name'>[],
  tasks: readonly { readonly name: string; readonly scheduledProgramNames: readonly string[] }[],
): boolean {
  if (!program.executingTaskName || programs.filter((item) => item.name === program.name).length !== 1) {
    return false;
  }
  const identities = [program.name, program.executingTaskName, ...programs.map(item => item.name),
    ...tasks.flatMap(task => [task.name, ...task.scheduledProgramNames])];
  if (identities.some(name => typeof name !== 'string' || name.length === 0)) return false;
  const programIdentity = program.name.toLowerCase(), taskIdentity = program.executingTaskName.toLowerCase();
  if (programs.filter(item => item.name.toLowerCase() === programIdentity).length !== 1
    || tasks.filter(task => task.name.toLowerCase() === taskIdentity).length !== 1
    || tasks.reduce((count, task) => count + task.scheduledProgramNames
      .filter(name => name.toLowerCase() === programIdentity).length, 0) !== 1) {
    return false;
  }
  const references = tasks.flatMap((task) => task.scheduledProgramNames
    .filter((name) => name === program.name).map(() => task));
  return references.length === 1 && references[0].name === program.executingTaskName &&
    tasks.filter((task) => task.name === program.executingTaskName).length === 1;
}

function diffPrograms(
  oldPrograms: NormalizedProgram[],
  newPrograms: NormalizedProgram[],
  oldTasks: NormalizedTask[],
  newTasks: NormalizedTask[],
  correspondence: CorrespondenceIssue[],
): ProgramDiff[] {
  const { added, removed, matched } = matchEntities(
    oldPrograms,
    newPrograms,
    (p) => p.name, correspondence, 'programs',
  );

  const diffs: ProgramDiff[] = [];

  // Added programs
  for (const prog of added) {
    const localTagDiffs = diffProgramLocalTags([], prog.localTags ?? [], correspondence, { kind: 'program', name: prog.name });
    const parameterDiffs = diffProgramParameters([], prog.parameters ?? [], correspondence, { kind: 'program', name: prog.name });
    diffs.push({
      name: prog.name,
      kind: 'added',
      newProgram: prog,
      routineDiffs: diffRoutines([], prog.routines, correspondence, { kind: 'program', name: prog.name }),
      tagDiffs: diffTags([], prog.tags, correspondence, { kind: 'program', name: prog.name }),
      ...(localTagDiffs.length > 0 ? { localTagDiffs } : {}),
      ...(parameterDiffs.length > 0 ? { parameterDiffs } : {}),
    });
  }

  // Removed programs
  for (const prog of removed) {
    const localTagDiffs = diffProgramLocalTags(prog.localTags ?? [], [], correspondence, { kind: 'program', name: prog.name });
    const parameterDiffs = diffProgramParameters(prog.parameters ?? [], [], correspondence, { kind: 'program', name: prog.name });
    diffs.push({
      name: prog.name,
      kind: 'removed',
      oldProgram: prog,
      routineDiffs: diffRoutines(prog.routines, [], correspondence, { kind: 'program', name: prog.name }),
      tagDiffs: diffTags(prog.tags, [], correspondence, { kind: 'program', name: prog.name }),
      ...(localTagDiffs.length > 0 ? { localTagDiffs } : {}),
      ...(parameterDiffs.length > 0 ? { parameterDiffs } : {}),
    });
  }

  // Matched programs — diff routines and tags within them
  for (const { oldItem, newItem } of matched) {
    const owner = { kind: 'program' as const, name: oldItem.name };
    const routineDiffs = diffRoutines(oldItem.routines, newItem.routines, correspondence, owner);
    const tagDiffs = diffTags(oldItem.tags, newItem.tags, correspondence, owner);
    const localTagDiffs = diffProgramLocalTags(oldItem.localTags ?? [], newItem.localTags ?? [], correspondence, owner);
    const parameterDiffs = diffProgramParameters(oldItem.parameters ?? [], newItem.parameters ?? [], correspondence, owner);
    const propertyNames = taskOwnsProgramDeclaration(oldItem, oldPrograms, oldTasks) &&
      taskOwnsProgramDeclaration(newItem, newPrograms, newTasks)
      ? PROGRAM_PROPS.filter((property) => property !== 'executingTaskName')
      : PROGRAM_PROPS;
    const propertyChanges = diffProperties(
      oldItem as unknown as Record<string, unknown>,
      newItem as unknown as Record<string, unknown>,
      propertyNames,
    );

    const hasChanges =
      routineDiffs.length > 0 ||
      tagDiffs.length > 0 ||
      localTagDiffs.length > 0 ||
      parameterDiffs.length > 0 ||
      propertyChanges.length > 0;

    if (hasChanges) {
      diffs.push({
        name: oldItem.name,
        kind: 'modified',
        oldProgram: oldItem,
        newProgram: newItem,
        routineDiffs,
        tagDiffs,
        ...(localTagDiffs.length > 0 ? { localTagDiffs } : {}),
        ...(parameterDiffs.length > 0 ? { parameterDiffs } : {}),
        propertyChanges,
      });
    }
  }

  return diffs;
}

function diffProgramParameters(
  oldParameters: NormalizedProgramParameter[],
  newParameters: NormalizedProgramParameter[],
  correspondence: CorrespondenceIssue[],
  owner: NonNullable<CorrespondenceIssue['owner']>,
): ParameterDiff[] {
  const { added, removed, matched } = matchEntities(oldParameters, newParameters, (item) => item.name, correspondence, 'parameters', owner);
  const diffs: ParameterDiff[] = [
    ...added.map((parameter) => ({ name: parameter.name, kind: 'added' as const, newParameter: parameter })),
    ...removed.map((parameter) => ({ name: parameter.name, kind: 'removed' as const, oldParameter: parameter })),
  ];
  for (const { oldItem, newItem } of matched) {
    const propertyChanges = diffProperties(
      oldItem as unknown as Record<string, unknown>,
      newItem as unknown as Record<string, unknown>,
      PROGRAM_PARAMETER_PROPS,
    );
    if (propertyChanges.length > 0) {
      diffs.push({ name: oldItem.name, kind: 'modified', propertyChanges,
        oldParameter: oldItem, newParameter: newItem });
    }
  }
  return diffs;
}

// ============================================================================
// Routines
// ============================================================================

const ROUTINE_PROPS = ['description', 'type'];

export function diffRoutines(
  oldRoutines: NormalizedRoutine[],
  newRoutines: NormalizedRoutine[],
  correspondence: CorrespondenceIssue[],
  owner: NonNullable<CorrespondenceIssue['owner']>,
): RoutineDiff[] {
  const { added, removed, matched } = matchEntities(
    oldRoutines,
    newRoutines,
    (r) => r.name, correspondence, 'routines', owner,
  );

  const diffs: RoutineDiff[] = [];

  for (const routine of added) {
    diffs.push({
      name: routine.name,
      kind: 'added',
      routineType: routine.type,
      newRoutine: routine,
      fbdDiff: routine.fbd ? diffFBD(undefined, routine.fbd) : undefined,
    });
  }

  for (const routine of removed) {
    diffs.push({
      name: routine.name,
      kind: 'removed',
      routineType: routine.type,
      oldRoutine: routine,
      fbdDiff: routine.fbd ? diffFBD(routine.fbd, undefined) : undefined,
    });
  }

  for (const { oldItem, newItem } of matched) {
    const propertyChanges = diffProperties(
      oldItem as unknown as Record<string, unknown>,
      newItem as unknown as Record<string, unknown>,
      ROUTINE_PROPS,
    );

    let rungDiffs: RungDiff[] | undefined;
    let rungAlignment: RoutineDiff['rungAlignment'];
    let stDiff: STDiff | undefined;

    if (newItem.type === 'RLL' || oldItem.type === 'RLL') {
      rungAlignment = alignRungs(oldItem.rungs, newItem.rungs);
      rungDiffs = diffRungs(rungAlignment);
    }

    if (newItem.type === 'ST' || oldItem.type === 'ST') {
      stDiff = diffStructuredText(oldItem.stContent, newItem.stContent);
    }

    const fbdDiff = oldItem.fbd || newItem.fbd ? diffFBD(oldItem.fbd, newItem.fbd) : undefined;
    const hasRungChanges = rungDiffs !== undefined && rungDiffs.length > 0;
    const hasSTChanges = stDiff !== undefined && stDiff.oldText !== stDiff.newText;
    const hasChanges = propertyChanges.length > 0 || hasRungChanges || hasSTChanges || fbdDiff?.hasChanges;

    if (hasChanges) {
      diffs.push({
        name: oldItem.name,
        kind: 'modified',
        routineType: newItem.type,
        rungDiffs: hasRungChanges ? rungDiffs : undefined,
        rungAlignment,
        stDiff: hasSTChanges ? stDiff : undefined,
        fbdDiff: fbdDiff?.hasChanges ? fbdDiff : undefined,
        propertyChanges: propertyChanges.length > 0 ? propertyChanges : undefined,
        oldRoutine: oldItem,
        newRoutine: newItem,
      });
    }
  }

  return diffs;
}

// ============================================================================
// Rungs (RLL)
// ============================================================================

const RUNG_PROPS = ['comment', 'type'];

/** Exported numbers change on insertion. Reserve unchanged sequence anchors first. */
function alignRungs(
  oldRungs: NormalizedRung[],
  newRungs: NormalizedRung[],
): NonNullable<RoutineDiff['rungAlignment']> {
  const key = (rung: NormalizedRung) => JSON.stringify([rung.raw, rung.comment, rung.type]);
  const oldKeys = oldRungs.map(key), newKeys = newRungs.map(key);
  const newKeySet = new Set(newKeys);
  // Metadata-only edits at the same logic positions need no sequence search.
  // Keep exact anchors when an unchanged full rung moved to another position.
  if (oldRungs.length === newRungs.length && oldRungs.every((rung, index) =>
    rung.raw === newRungs[index].raw && (oldKeys[index] === newKeys[index] || !newKeySet.has(oldKeys[index])))) {
    return oldRungs.map((oldRung, index) => ({ oldRung, newRung: newRungs[index] }));
  }
  const anchors = oldKeys.some(key => newKeySet.has(key)) ? exactRungAnchors(oldKeys, newKeys) : [];
  const pairs: NonNullable<RoutineDiff['rungAlignment']> = [];
  let oldCursor = 0, newCursor = 0;
  const span = (oldEnd: number, newEnd: number) => {
    const oldStart = oldCursor, newStart = newCursor;
    // Within an unanchored span, prefer a small logic edit over an unrelated insertion.
    const tokens = (raw: string) => new Set(raw.match(/[\w.$:]+/g) ?? []);
    const oldTokens = oldRungs.slice(oldCursor, oldEnd).map(rung => tokens(rung.raw));
    const newTokens = newRungs.slice(newCursor, newEnd).map(rung => tokens(rung.raw));
    const editCost = (i: number, j: number) => {
      if (oldRungs[i].number - i !== newRungs[j].number - j)
        return Infinity;
      const oldSet = oldTokens[i - oldStart], newSet = newTokens[j - newStart];
      const common = [...oldSet].filter(token => newSet.has(token)).length;
      return Math.max(0.25, 1 - common / Math.max(1, oldSet.size, newSet.size));
    };
    for (const pair of alignRungSequence(oldStart, oldEnd, newStart, newEnd, editCost)) {
      pairs.push({ oldRung: pair.oldIndex === undefined ? undefined : oldRungs[pair.oldIndex],
        newRung: pair.newIndex === undefined ? undefined : newRungs[pair.newIndex] });
    }
    oldCursor = oldEnd; newCursor = newEnd;
  };
  for (const { oldIndex, newIndex } of anchors) {
    span(oldIndex, newIndex);
    pairs.push({ oldRung: oldRungs[oldIndex], newRung: newRungs[newIndex] });
    oldCursor = oldIndex + 1; newCursor = newIndex + 1;
  }
  span(oldRungs.length, newRungs.length);
  return pairs;
}

function diffRungs(alignment: NonNullable<RoutineDiff['rungAlignment']>): RungDiff[] {
  const diffs: RungDiff[] = [];
  for (const { oldRung: oldItem, newRung: newItem } of alignment) {
    if (!oldItem || !newItem) {
      diffs.push({
        rungNumber: (newItem ?? oldItem)!.number,
        kind: newItem ? 'added' : 'removed',
        oldRung: oldItem,
        newRung: newItem,
      });
      continue;
    }
    // Compare rung raw text (the canonical representation of the logic)
    const rawChanged = oldItem.raw !== newItem.raw;
    const propertyChanges = diffProperties(
      oldItem as unknown as Record<string, unknown>,
      newItem as unknown as Record<string, unknown>,
      RUNG_PROPS,
    );

    if (rawChanged || propertyChanges.length > 0) {
      diffs.push({
        rungNumber: newItem.number,
        kind: 'modified',
        oldRung: oldItem,
        newRung: newItem,
        propertyChanges: propertyChanges.length > 0 ? propertyChanges : undefined,
      });
    }
  }

  // Sort by rung number for stable output
  diffs.sort((a, b) => a.rungNumber - b.rungNumber);

  return diffs;
}

// ============================================================================
// Structured Text (ST)
// ============================================================================

function stLinesToString(lines?: STLine[]): string {
  if (!lines || lines.length === 0) return '';
  return lines.map((l) => l.text).join('\n');
}

function diffStructuredText(
  oldContent?: STLine[],
  newContent?: STLine[],
): STDiff {
  return {
    oldText: stLinesToString(oldContent),
    newText: stLinesToString(newContent),
  };
}

// ============================================================================
// Tags
// ============================================================================

const TAG_PROPS = [
  'tagType', 'dataType', 'radix', 'externalAccess',
  'scope', 'description', 'aliasFor', 'value',
  'dimensions', 'constant', 'canForce', 'comments', 'forceData', 'data',
];

function diffTags(
  oldTags: NormalizedTag[],
  newTags: NormalizedTag[],
  correspondence: CorrespondenceIssue[],
  owner?: CorrespondenceIssue['owner'],
): TagDiff[] {
  const { added, removed, matched } = matchEntities(
    oldTags,
    newTags,
    (t) => t.name, correspondence, 'tags', owner,
  );

  const diffs: TagDiff[] = [];

  for (const tag of added) {
    diffs.push({ name: tag.name, kind: 'added', newTag: tag });
  }

  for (const tag of removed) {
    diffs.push({ name: tag.name, kind: 'removed', oldTag: tag });
  }

  for (const { oldItem, newItem } of matched) {
    const propertyChanges = diffProperties(
      oldItem as unknown as Record<string, unknown>,
      newItem as unknown as Record<string, unknown>,
      TAG_PROPS,
    );
    if (propertyChanges.length > 0) {
      diffs.push({
        name: oldItem.name,
        kind: 'modified',
        propertyChanges,
        oldTag: oldItem,
        newTag: newItem,
      });
    }
  }

  return diffs;
}

// ============================================================================
// Program Local Tags
// ============================================================================

const PROGRAM_LOCAL_TAG_PROPS = [
  'uid', 'parentUid', 'dataTypeUid', 'dataType', 'scope', 'programName',
  'dimensions', 'radix', 'externalAccess', 'verified', 'description',
  'comments', 'defaultData', 'defaultValue',
];

function diffProgramLocalTags(
  oldTags: NormalizedProgramLocalTag[],
  newTags: NormalizedProgramLocalTag[],
  correspondence: CorrespondenceIssue[],
  owner: NonNullable<CorrespondenceIssue['owner']>,
): ProgramLocalTagDiff[] {
  const { added, removed, matched } = matchEntities(oldTags, newTags, (tag) => tag.name, correspondence, 'localTags', owner);
  const diffs: ProgramLocalTagDiff[] = [
    ...added.map((tag) => ({ name: tag.name, kind: 'added' as const, newTag: tag })),
    ...removed.map((tag) => ({ name: tag.name, kind: 'removed' as const, oldTag: tag })),
  ];
  for (const { oldItem, newItem } of matched) {
    const propertyChanges = diffProperties(
      oldItem as unknown as Record<string, unknown>,
      newItem as unknown as Record<string, unknown>,
      PROGRAM_LOCAL_TAG_PROPS,
    );
    if (propertyChanges.length > 0) {
      diffs.push({
        name: oldItem.name,
        kind: 'modified',
        propertyChanges,
        oldTag: oldItem,
        newTag: newItem,
      });
    }
  }
  return diffs;
}

// ============================================================================
// Data Types
// ============================================================================

const DATATYPE_PROPS = ['family', 'class', 'description'];
const MEMBER_PROPS = [
  'dataType',
  'dimension',
  'dimensions',
  'radix',
  'hidden',
  'storageTarget',
  'bitNumber',
  'externalAccess',
  'description',
];

export function diffDataTypes(
  oldTypes: NormalizedDataType[],
  newTypes: NormalizedDataType[],
  correspondence: CorrespondenceIssue[],
): DataTypeDiff[] {
  const { added, removed, matched } = matchEntities(
    oldTypes,
    newTypes,
    (dt) => dt.name, correspondence, 'dataTypes',
  );

  const diffs: DataTypeDiff[] = [];

  for (const dt of added) {
    diffs.push({
      name: dt.name,
      kind: 'added',
      memberDiffs: diffDataTypeMembers([], dt.members, correspondence, { kind: 'dataType', name: dt.name }),
      newDataType: dt,
    });
  }

  for (const dt of removed) {
    diffs.push({
      name: dt.name,
      kind: 'removed',
      memberDiffs: diffDataTypeMembers(dt.members, [], correspondence, { kind: 'dataType', name: dt.name }),
      oldDataType: dt,
    });
  }

  for (const { oldItem, newItem } of matched) {
    const propertyChanges = diffProperties(
      oldItem as unknown as Record<string, unknown>,
      newItem as unknown as Record<string, unknown>,
      DATATYPE_PROPS,
    );
    propertyChanges.push(...declarationOrder(oldItem.members, newItem.members, 'memberOrder'));
    const memberDiffs = diffDataTypeMembers(oldItem.members, newItem.members, correspondence, { kind: 'dataType', name: oldItem.name });

    if (propertyChanges.length > 0 || memberDiffs.length > 0) {
      diffs.push({
        name: oldItem.name,
        kind: 'modified',
        memberDiffs,
        propertyChanges: propertyChanges.length > 0 ? propertyChanges : undefined,
        oldDataType: oldItem,
        newDataType: newItem,
      });
    }
  }

  return diffs;
}

function diffDataTypeMembers(
  oldMembers: NormalizedDataTypeMember[],
  newMembers: NormalizedDataTypeMember[],
  correspondence: CorrespondenceIssue[],
  owner: NonNullable<CorrespondenceIssue['owner']>,
): DataTypeMemberDiff[] {
  const { added, removed, matched } = matchEntities(
    oldMembers,
    newMembers,
    (m) => m.name, correspondence, 'members', owner,
  );

  const diffs: DataTypeMemberDiff[] = [];

  for (const member of added) {
    diffs.push({ name: member.name, kind: 'added', newMember: member });
  }

  for (const member of removed) {
    diffs.push({ name: member.name, kind: 'removed', oldMember: member });
  }

  for (const { oldItem, newItem } of matched) {
    const propertyChanges = diffProperties(
      oldItem as unknown as Record<string, unknown>,
      newItem as unknown as Record<string, unknown>,
      MEMBER_PROPS,
    );
    if (propertyChanges.length > 0) {
      diffs.push({
        name: oldItem.name,
        kind: 'modified',
        propertyChanges,
        oldMember: oldItem,
        newMember: newItem,
      });
    }
  }

  return diffs;
}

// ============================================================================
// AOIs
// ============================================================================

const AOI_PROPS = [
  'description', 'revision', 'revisionExtension', 'vendor', 'class',
  'executePrescan', 'executePostscan', 'executeEnableInFalse',
  'revisionNote', 'helpText',
];

const AOI_PARAMETER_PROPS = [
  'tagType', 'dataType', 'usage', 'radix', 'dimensions', 'required', 'visible',
  'constant', 'externalAccess', 'description', 'comments', 'defaultValue', 'defaultData',
];

const AOI_LOCAL_TAG_PROPS = [
  'dataType', 'radix', 'dimensions', 'externalAccess', 'description', 'comments',
  'defaultValue', 'defaultData',
];

function diffAOIParameters(oldParameters: AOIParameter[], newParameters: AOIParameter[],
  correspondence: CorrespondenceIssue[], owner: NonNullable<CorrespondenceIssue['owner']>): AOIParameterDiff[] {
  const { added, removed, matched } = matchEntities(oldParameters, newParameters,
    parameter => parameter.name, correspondence, 'parameters', owner);
  const diffs: AOIParameterDiff[] = [
    ...added.map(parameter => ({ name: parameter.name, kind: 'added' as const, newParameter: parameter })),
    ...removed.map(parameter => ({ name: parameter.name, kind: 'removed' as const, oldParameter: parameter })),
  ];
  for (const { oldItem, newItem } of matched) {
    const propertyChanges = diffProperties(oldItem as unknown as Record<string, unknown>,
      newItem as unknown as Record<string, unknown>, AOI_PARAMETER_PROPS);
    if (propertyChanges.length) diffs.push({ name: oldItem.name, kind: 'modified', propertyChanges,
      oldParameter: oldItem, newParameter: newItem });
  }
  return diffs;
}

function diffAOILocalTags(oldTags: AOILocalTag[], newTags: AOILocalTag[],
  correspondence: CorrespondenceIssue[], owner: NonNullable<CorrespondenceIssue['owner']>): AOILocalTagDiff[] {
  const { added, removed, matched } = matchEntities(oldTags, newTags,
    tag => tag.name, correspondence, 'localTags', owner);
  const diffs: AOILocalTagDiff[] = [
    ...added.map(tag => ({ name: tag.name, kind: 'added' as const, newTag: tag })),
    ...removed.map(tag => ({ name: tag.name, kind: 'removed' as const, oldTag: tag })),
  ];
  for (const { oldItem, newItem } of matched) {
    const propertyChanges = diffProperties(oldItem as unknown as Record<string, unknown>,
      newItem as unknown as Record<string, unknown>, AOI_LOCAL_TAG_PROPS);
    if (propertyChanges.length) diffs.push({ name: oldItem.name, kind: 'modified', propertyChanges,
      oldTag: oldItem, newTag: newItem });
  }
  return diffs;
}

function diffAOIs(
  oldAOIs: NormalizedAOI[],
  newAOIs: NormalizedAOI[],
  correspondence: CorrespondenceIssue[],
): AOIDiff[] {
  const { added, removed, matched } = matchEntities(
    oldAOIs,
    newAOIs,
    (a) => a.name, correspondence, 'aois',
  );

  const diffs: AOIDiff[] = [];

  for (const aoi of added) {
    const owner = { kind: 'aoi' as const, name: aoi.name };
    diffs.push({ name: aoi.name, kind: 'added', newAOI: aoi,
      parameterDiffs: diffAOIParameters([], aoi.parameters, correspondence, owner),
      localTagDiffs: diffAOILocalTags([], aoi.localTags, correspondence, owner),
      routineDiffs: diffRoutines([], aoi.routines, correspondence, owner) });
  }

  for (const aoi of removed) {
    const owner = { kind: 'aoi' as const, name: aoi.name };
    diffs.push({ name: aoi.name, kind: 'removed', oldAOI: aoi,
      parameterDiffs: diffAOIParameters(aoi.parameters, [], correspondence, owner),
      localTagDiffs: diffAOILocalTags(aoi.localTags, [], correspondence, owner),
      routineDiffs: diffRoutines(aoi.routines, [], correspondence, owner) });
  }

  for (const { oldItem, newItem } of matched) {
    const owner = { kind: 'aoi' as const, name: oldItem.name };
    const propertyChanges = diffProperties(
      oldItem as unknown as Record<string, unknown>,
      newItem as unknown as Record<string, unknown>,
      AOI_PROPS,
    );
    propertyChanges.push(...declarationOrder(oldItem.parameters, newItem.parameters, 'parameterOrder'));

    const parameterDiffs = diffAOIParameters(oldItem.parameters, newItem.parameters, correspondence, owner);
    const localTagDiffs = diffAOILocalTags(oldItem.localTags, newItem.localTags, correspondence, owner);

    // Check routines within the AOI
    const routineDiffs = diffRoutines(oldItem.routines, newItem.routines, correspondence, owner);

    const hasChanges = propertyChanges.length > 0 || parameterDiffs.length > 0
      || localTagDiffs.length > 0 || routineDiffs.length > 0;

    if (hasChanges) {
      diffs.push({
        name: oldItem.name,
        kind: 'modified',
        propertyChanges: propertyChanges.length > 0 ? propertyChanges : undefined,
        oldAOI: oldItem,
        newAOI: newItem,
        routineDiffs,
        parameterDiffs,
        localTagDiffs,
      });
    }
  }

  return diffs;
}

// ============================================================================
// Modules
// ============================================================================

const MODULE_PROPS = [
  'name', 'catalogNumber', 'description', 'vendorId', 'productType',
  'productCode', 'majorRevision', 'minorRevision', 'category',
  'parentModuleName', 'parentPortId', 'slot', 'inhibited', 'majorFault',
  'safetyEnabled', 'eKeyState',
];

function diffModules(
  oldModules: NormalizedModule[],
  newModules: NormalizedModule[],
  correspondence: CorrespondenceIssue[],
): ModuleDiff[] {
  // Generated module positions do not establish a missing source identity.
  const { added, removed, matched } = matchEntities(
    oldModules,
    newModules,
    (m) => m.name, correspondence, 'modules',
  );

  const diffs: ModuleDiff[] = [];

  for (const mod of added) {
    diffs.push({ name: mod.name, id: mod.id, kind: 'added', newModule: mod });
  }

  for (const mod of removed) {
    diffs.push({ name: mod.name, id: mod.id, kind: 'removed', oldModule: mod });
  }

  for (const { oldItem, newItem } of matched) {
    const propertyChanges = diffProperties(
      oldItem as unknown as Record<string, unknown>,
      newItem as unknown as Record<string, unknown>,
      MODULE_PROPS,
    );

    // Also compare ports and connections via deep equality
    const portsChanged = !valuesEqual(oldItem.ports, newItem.ports);
    const connectionsChanged = !valuesEqual(oldItem.connections, newItem.connections);

    if (propertyChanges.length > 0 || portsChanged || connectionsChanged) {
      const allChanges = [...propertyChanges];
      if (portsChanged) {
        allChanges.push({ property: 'ports', oldValue: oldItem.ports, newValue: newItem.ports });
      }
      if (connectionsChanged) {
        allChanges.push({ property: 'connections', oldValue: oldItem.connections, newValue: newItem.connections });
      }

      diffs.push({
        name: oldItem.name,
        id: oldItem.id,
        kind: 'modified',
        propertyChanges: allChanges,
        oldModule: oldItem,
        newModule: newItem,
      });
    }
  }

  return diffs;
}
