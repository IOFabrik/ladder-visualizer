/**
 * diffControllers — Core diff engine for NormalizedController instances.
 *
 * Compares two controllers and produces a structured L5XDiff describing
 * every change at each domain level (tasks, programs, parameters, routines, rungs, tags,
 * data types, AOIs, modules).
 *
 * Entities match by name within their owner, rungs by their content. The order of the
 * programs in a task, the members of a data type and the parameters of an AOI is significant.
 */

import type {
  AOILocalTag, AOIParameter, NormalizedAOI, NormalizedController, NormalizedControllerProperties, NormalizedDataType,
  NormalizedDataTypeMember, NormalizedModule, NormalizedProgram, NormalizedProgramLocalTag, NormalizedProgramParameter,
  NormalizedTag, NormalizedTask,
} from '../types';
import type { ChangeKind, CorrespondenceIssue, DataTypeDiff, L5XDiff, PropertyChange, RoutineDiff } from './types';
import { diffRoutines } from './diffRoutines';
import { matchEntities, diffProperties, valuesEqual } from './matching';

/** Every entity whose fields are compared, by the name that a preview gives to its model. */
interface Entities {
  controller: NormalizedControllerProperties;
  task: NormalizedTask;
  program: NormalizedProgram;
  tag: NormalizedTag;
  programParameter: NormalizedProgramParameter;
  programLocalTag: NormalizedProgramLocalTag;
  dataType: NormalizedDataType;
  member: NormalizedDataTypeMember;
  aoi: NormalizedAOI;
  aoiParameter: AOIParameter;
  aoiLocalTag: AOILocalTag;
  module: NormalizedModule;
}

/** The fields that count as a change, for L5X exports and ACD previews. The scope and the program name of a tag describe its owner. */
const PROPERTIES: { readonly [Kind in keyof Entities]: readonly (keyof Entities[Kind] & string)[] } = {
  controller: ['name', 'description', 'serialNumber', 'commPath', 'processorType', 'createdDate', 'modifiedDate'],
  task: ['name', 'type', 'description', 'rate', 'priority', 'watchdog', 'disableUpdateOutputs',
    'inhibited', 'verified', 'class', 'event', 'scheduledProgramNames'],
  program: ['name', 'uid', 'parentUid', 'useAsFolder', 'programType', 'description',
    'mainRoutineName', 'preStateRoutineName', 'faultRoutineName', 'executingTaskName',
    'testEdits', 'verified', 'editsExist', 'disabled', 'initialStepIndex', 'initialState',
    'completeStateIfNotImplemented', 'lossOfCommunicationCommand', 'externalRequestAction',
    'equipmentId', 'recipePhaseNames', 'lastScanTime', 'maxScanTime', 'synchronizeRedundancyDataAfterExecution'],
  tag: ['name', 'tagType', 'dataType', 'radix', 'dimensions', 'constant', 'canForce', 'externalAccess',
    'description', 'aliasFor', 'comments', 'forceData', 'data', 'value'],
  programParameter: ['name', 'dataType', 'usage', 'tagType', 'uid', 'parentUid', 'dataTypeUid', 'dimensions',
    'radix', 'required', 'visible', 'constant', 'externalAccess', 'verified', 'description', 'comments', 'defaultData'],
  programLocalTag: ['name', 'dataType', 'uid', 'parentUid', 'dataTypeUid', 'dimensions', 'radix', 'externalAccess',
    'verified', 'description', 'comments', 'defaultData', 'defaultValue'],
  dataType: ['name', 'family', 'class', 'description'],
  member: ['name', 'dataType', 'dimension', 'dimensions', 'radix', 'hidden', 'storageTarget', 'bitNumber',
    'externalAccess', 'description'],
  aoi: ['name', 'description', 'revision', 'revisionExtension', 'vendor', 'class', 'createdDate', 'createdBy',
    'editedDate', 'editedBy', 'revisionNote', 'helpText', 'executePrescan', 'executePostscan', 'executeEnableInFalse'],
  aoiParameter: ['name', 'tagType', 'dataType', 'usage', 'radix', 'dimensions', 'required', 'visible',
    'constant', 'externalAccess', 'description', 'comments', 'defaultValue', 'defaultData'],
  aoiLocalTag: ['name', 'dataType', 'radix', 'externalAccess', 'description', 'comments', 'defaultValue',
    'defaultData', 'dimensions'],
  module: ['name', 'catalogNumber', 'description', 'vendorId', 'productType', 'productCode', 'majorRevision',
    'minorRevision', 'parentModuleName', 'parentPortId', 'slot', 'inhibited', 'majorFault',
    'safetyEnabled', 'eKeyState', 'ports', 'connections'],
};

/** Compare the fields of one entity. An absent side has no values. */
export function diffEntity<Kind extends keyof Entities>(
  kind: Kind, oldItem: Partial<Entities[Kind]> | undefined, newItem: Partial<Entities[Kind]> | undefined,
): PropertyChange[] {
  return diffProperties<Partial<Entities[Kind]>>(oldItem ?? {}, newItem ?? {}, PROPERTIES[kind]);
}

/** Compare the order of the names in both lists. Order requires unique case-insensitive identities. */
export function declarationOrder(oldItems: readonly { name: string }[], newItems: readonly { name: string }[], property: string) {
  const oldNames = oldItems.map(item => item.name), newNames = newItems.map(item => item.name);
  const oldKeys = new Set(oldNames), newKeys = new Set(newNames);
  if (oldNames.some(name => !name) || newNames.some(name => !name)
    || new Set(oldNames.map(name => name.toUpperCase())).size !== oldNames.length
    || new Set(newNames.map(name => name.toUpperCase())).size !== newNames.length
    || valuesEqual(oldNames.filter(name => newKeys.has(name)), newNames.filter(name => oldKeys.has(name)))) return [];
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
  return compareControllers(oldController, newController, (previous, current, owner, correspondence) =>
    diffRoutines(previous?.routines ?? [], current?.routines ?? [], correspondence, owner));
}

type RoutineOwner = NormalizedProgram | NormalizedAOI;
/** Compares the routines of one program or AOI. A missing side was added or removed as a whole. */
export type CompareRoutines = (previous: RoutineOwner | undefined, current: RoutineOwner | undefined,
  owner: { kind: 'program' | 'aoi'; name: string }, correspondence: CorrespondenceIssue[]) => RoutineDiff[];

/** Compare two controllers with the caller's own comparison of each owner's routines. */
export function compareControllers(
  oldController: NormalizedController,
  newController: NormalizedController,
  compareRoutines: CompareRoutines,
): L5XDiff {
  const correspondence: CorrespondenceIssue[] = [];
  const root = { correspondence };
  const oldTasks = oldController.tasks ?? [], newTasks = newController.tasks ?? [];
  const ownedByTask = (program: NormalizedProgram, side: NormalizedController) =>
    taskOwnsProgramDeclaration(program, side.programs, side.tasks ?? []);
  return {
    controllerInfo: { changes: diffEntity('controller', oldController, newController) },
    tasks: diffCollection(root, 'tasks', oldTasks, newTasks, changed('task', 'Task')),
    programs: diffCollection(root, 'programs', oldController.programs, newController.programs, (previous, current, name) => {
      const owned = { correspondence, owner: { kind: 'program' as const, name } };
      const propertyChanges = modifications('program', previous, current).filter(change => change.property !== 'executingTaskName'
        || !(ownedByTask(previous!, oldController) && ownedByTask(current!, newController)));
      const routineDiffs = compareRoutines(previous, current, owned.owner, correspondence);
      const tagDiffs = diffCollection(owned, 'tags', previous?.tags, current?.tags, changed('tag', 'Tag'));
      const localTagDiffs = diffCollection(owned, 'localTags', previous?.localTags, current?.localTags, changed('programLocalTag', 'Tag'));
      const parameterDiffs = diffCollection(owned, 'parameters', previous?.parameters, current?.parameters, changed('programParameter', 'Parameter'));
      return {
        ...sides('Program', previous, current),
        routineDiffs,
        tagDiffs,
        ...(localTagDiffs.length ? { localTagDiffs } : {}),
        ...(parameterDiffs.length ? { parameterDiffs } : {}),
        ...(propertyChanges.length ? { propertyChanges } : {}),
      };
    }),
    tags: diffCollection(root, 'tags', oldController.tags, newController.tags, changed('tag', 'Tag')),
    dataTypes: diffDataTypes(oldController.dataTypes, newController.dataTypes, correspondence),
    aois: diffCollection(root, 'aois', oldController.aois, newController.aois, (previous, current, name) => {
      const owned = { correspondence, owner: { kind: 'aoi' as const, name } };
      const propertyChanges = modifications('aoi', previous, current);
      if (previous && current) propertyChanges.push(...declarationOrder(previous.parameters, current.parameters, 'parameterOrder'));
      return {
        ...sides('AOI', previous, current),
        ...(propertyChanges.length ? { propertyChanges } : {}),
        parameterDiffs: diffCollection(owned, 'parameters', previous?.parameters, current?.parameters, changed('aoiParameter', 'Parameter')),
        localTagDiffs: diffCollection(owned, 'localTags', previous?.localTags, current?.localTags, changed('aoiLocalTag', 'Tag')),
        routineDiffs: compareRoutines(previous, current, owned.owner, correspondence),
      };
    }),
    // Generated module positions do not establish a missing source identity.
    modules: diffCollection(root, 'modules', oldController.modules, newController.modules, (previous, current) => ({
      id: (previous ?? current)!.id, ...changed('module', 'Module')(previous, current),
    })),
    ...(correspondence.length ? { correspondence } : {}),
  };
}

export function diffDataTypes(
  oldTypes: NormalizedDataType[], newTypes: NormalizedDataType[], correspondence: CorrespondenceIssue[],
): DataTypeDiff[] {
  return diffCollection({ correspondence }, 'dataTypes', oldTypes, newTypes, (previous, current, name) => {
    const propertyChanges = modifications('dataType', previous, current);
    if (previous && current) propertyChanges.push(...declarationOrder(previous.members, current.members, 'memberOrder'));
    return {
      ...sides('DataType', previous, current),
      memberDiffs: diffCollection({ correspondence, owner: { kind: 'dataType', name } }, 'members',
        previous?.members, current?.members, changed('member', 'Member')),
      ...(propertyChanges.length ? { propertyChanges } : {}),
    };
  });
}

/**
 * Match one collection by name and describe each added, removed and modified item.
 * A matched item is modified when any list in its description has an entry.
 */
function diffCollection<Item extends CorrespondenceIssue['oldItems'][number], Details extends object>(
  { correspondence, owner }: { correspondence: CorrespondenceIssue[]; owner?: CorrespondenceIssue['owner'] },
  collection: string, oldItems: Item[] = [], newItems: Item[] = [],
  describe: (previous: Item | undefined, current: Item | undefined, name: string) => Details,
): Array<{ name: string; kind: ChangeKind } & Details> {
  const { added, removed, matched } = matchEntities(oldItems, newItems, item => item.name, correspondence, collection, owner);
  return [
    ...added.map(item => ({ name: item.name, kind: 'added' as const, ...describe(undefined, item, item.name) })),
    ...removed.map(item => ({ name: item.name, kind: 'removed' as const, ...describe(item, undefined, item.name) })),
    ...matched.map(({ oldItem, newItem }) => ({ name: oldItem.name, kind: 'modified' as const, ...describe(oldItem, newItem, oldItem.name) }))
      .filter(diff => Object.values(diff).some(value => Array.isArray(value) && value.length > 0)),
  ];
}

type Sides<Label extends string, Item> = { [Side in `old${Label}` | `new${Label}`]?: Item };
/** Both versions of an item under the names that its diff type gives them. */
function sides<Label extends string, Item>(label: Label, previous: Item | undefined, current: Item | undefined) {
  return { ...(previous ? { [`old${label}`]: previous } : {}), ...(current ? { [`new${label}`]: current } : {}) } as Sides<Label, Item>;
}

/** The changed fields of an item that both versions have. */
const modifications = <Kind extends keyof Entities>(kind: Kind, previous: Entities[Kind] | undefined, current: Entities[Kind] | undefined) =>
  previous && current ? diffEntity(kind, previous, current) : [];

/** Describe an item that has fields only. */
const changed = <Kind extends keyof Entities, Label extends string>(kind: Kind, label: Label) =>
  (previous: Entities[Kind] | undefined, current: Entities[Kind] | undefined): Sides<Label, Entities[Kind]> & { propertyChanges?: PropertyChange[] } => {
    const propertyChanges = modifications(kind, previous, current);
    return { ...sides(label, previous, current), ...(propertyChanges.length ? { propertyChanges } : {}) };
  };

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
