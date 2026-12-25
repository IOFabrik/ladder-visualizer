import { logicKey, sameLogic } from '../names';
import { groupBy } from '../source-elements';
import type { NormalizedRoutine, NormalizedRung, PlcVendorFragment, STLine } from '../types';
import type { CorrespondenceIssue, RoutineDiff, RoutineEditComparison, RungDiff } from './types';
import { diffFBD, type FBDDirectSources } from './diffFBD';
import { diffProperties, matchEntities } from './matching';
import { alignSequence, exactSequenceAnchors, logicEditCost, logicTokens, minimumEditCost } from './sequence-alignment';

const ROUTINE_PROPS: readonly (keyof NormalizedRoutine)[] = ['name', 'description', 'type'];
const RUNG_PROPS: readonly (keyof NormalizedRung)[] = ['comment', 'type'];
type RungAlignment = NonNullable<RoutineDiff['rungAlignment']>;

/** Compare every routine of one program or AOI. */
export function diffRoutines(
  oldRoutines: NormalizedRoutine[],
  newRoutines: NormalizedRoutine[],
  correspondence: CorrespondenceIssue[],
  owner: NonNullable<CorrespondenceIssue['owner']>,
): RoutineDiff[] {
  const { added, removed, matched } = matchEntities(oldRoutines, newRoutines, routine => routine.name, correspondence, 'routines', owner);
  return [
    ...added.map(routine => diffRoutine(undefined, routine)),
    ...removed.map(routine => diffRoutine(routine, undefined)),
    ...matched.map(({ oldItem, newItem }) => diffRoutine(oldItem, newItem)),
  ].filter(diff => diff !== undefined);
}

function diffRoutine(oldRoutine: NormalizedRoutine | undefined, newRoutine: NormalizedRoutine | undefined): RoutineDiff | undefined {
  const header = diffRoutineHeader(oldRoutine, newRoutine);
  if (!oldRoutine?.editBodies && !newRoutine?.editBodies) return withBody(header, diffRoutineBody(oldRoutine, newRoutine));
  const compared = compareRoutineBodies(header, { bodies: separateBodies(oldRoutine), available: true }, { bodies: separateBodies(newRoutine), available: true });
  return compared.available ? compared.diff : { ...header, bodyComparison: 'unavailable', editComparisons: compared.editComparisons };
}

/** The changes outside the body. The result has no `propertyChanges` when a routine on both sides has the same header. */
export function diffRoutineHeader(
  oldRoutine: NormalizedRoutine | undefined, newRoutine: NormalizedRoutine | undefined, properties = ROUTINE_PROPS,
): RoutineDiff {
  const propertyChanges = oldRoutine && newRoutine ? diffProperties(oldRoutine, newRoutine, properties) : [];
  return {
    name: (newRoutine ?? oldRoutine)!.name,
    kind: oldRoutine ? newRoutine ? 'modified' : 'removed' : 'added',
    routineType: (newRoutine ?? oldRoutine)!.type,
    ...(propertyChanges.length ? { propertyChanges } : {}),
    oldRoutine, newRoutine,
  };
}

/** A header change beside a body that cannot be compared. */
export function withoutBody(header: RoutineDiff): RoutineDiff | undefined {
  return header.kind === 'modified' && !header.propertyChanges ? undefined : { ...header, bodyComparison: 'unavailable' };
}

export interface RoutineBodyDiff extends Pick<RoutineDiff, 'rungDiffs' | 'rungAlignment' | 'stDiff' | 'fbdDiff'> {
  changed: boolean;
  /** False when some FBD elements could not be paired. The listed changes then prove nothing. */
  complete: boolean;
}

export function withBody(header: RoutineDiff, { changed, complete: _complete, ...body }: RoutineBodyDiff): RoutineDiff | undefined {
  return changed || header.kind !== 'modified' || header.propertyChanges ? { ...header, ...body } : undefined;
}

/** Compare the logic of one routine, or of one online edit body. */
export function diffRoutineBody(
  oldRoutine: NormalizedRoutine | undefined, newRoutine: NormalizedRoutine | undefined, fbdSources?: FBDDirectSources,
): RoutineBodyDiff {
  const fbdDiff = oldRoutine?.fbd || newRoutine?.fbd ? diffFBD(oldRoutine?.fbd, newRoutine?.fbd, fbdSources) : undefined;
  const complete = fbdDiff?.complete ?? true;
  // A whole added or removed routine needs no list of its rungs or lines.
  if (!oldRoutine || !newRoutine) return { changed: true, complete, ...(fbdDiff ? { fbdDiff } : {}) };
  const either = (type: NormalizedRoutine['type']) => oldRoutine.type === type || newRoutine.type === type;
  const rungAlignment = either('RLL') ? alignRungs(oldRoutine.rungs, newRoutine.rungs) : undefined;
  const rungDiffs = rungAlignment && diffRungs(rungAlignment);
  const stDiff = { oldText: linesToString(oldRoutine.stContent), newText: linesToString(newRoutine.stContent) };
  const body = {
    ...(rungAlignment ? { rungAlignment } : {}),
    ...(rungDiffs?.length ? { rungDiffs } : {}),
    ...(either('ST') && !sameLogic(stDiff.oldText, stDiff.newText) ? { stDiff } : {}),
    ...(fbdDiff?.hasChanges ? { fbdDiff } : {}),
  };
  return { ...body, complete, changed: Boolean(body.rungDiffs || body.stDiff || body.fbdDiff) };
}

/** One body of a routine as a routine of its own. */
export interface RoutineBody {
  onlineEditType?: string;
  /** Absent when the source shows a body that cannot be compared. */
  routine?: NormalizedRoutine;
  sourcePath?: string;
  /** The FBD source of this body, which gives its elements their identity. */
  fragment?: PlcVendorFragment['value'];
}
export interface RoutineBodies {
  bodies: RoutineBody[];
  available: boolean;
  reason?: string;
}

/** Every body of a routine with the header of that routine. */
export function separateBodies(routine: NormalizedRoutine | undefined): RoutineBody[] {
  if (!routine?.editBodies) return routine ? [{ routine }] : [];
  const { editBodies, ...own } = routine;
  return editBodies.map(({ onlineEditType, rungs, stContent, fbd }) => ({ onlineEditType, routine: { ...own, rungs, stContent, fbd } }));
}

export const labelKey = (body: RoutineBody) => body.onlineEditType === undefined ? '\u0000' : `\u0001${body.onlineEditType}`;
/** Without a document there is no source, and normalized values identify the FBD elements. */
const fbdSources = (previous?: RoutineBody, current?: RoutineBody): FBDDirectSources | undefined =>
  previous?.fragment === undefined && current?.fragment === undefined ? undefined : { previous: previous?.fragment, current: current?.fragment };
const hasRepeatedLabel = (bodies: RoutineBody[]) => new Set(bodies.map(labelKey)).size !== bodies.length;
/** Whether one revision's bodies identify themselves, so that another revision could be compared with them. */
function identifiable({ available, bodies }: RoutineBodies): boolean {
  return available && !hasRepeatedLabel(bodies) && bodies.every(body =>
    !body.routine?.fbd || diffFBD(body.routine.fbd, body.routine.fbd, fbdSources(body, body)).complete);
}

export interface RoutineBodyComparison {
  diff?: RoutineDiff;
  available: boolean;
  reason?: string;
  /** The revisions that are unavailable on their own. Without them, only the pair could not be matched. */
  failed?: Array<'previous' | 'current'>;
  unpairedFBD?: boolean;
  /** Every labelled or unavailable body, including unchanged bodies. */
  editComparisons?: RoutineEditComparison[];
}

/** Compare each body with the body of the same edit type. */
export function compareRoutineBodies(header: RoutineDiff, old: RoutineBodies, next: RoutineBodies): RoutineBodyComparison {
  const oldBodies = groupBy(old.bodies, labelKey), newBodies = groupBy(next.bodies, labelKey);
  const repeated = hasRepeatedLabel(old.bodies) || hasRepeatedLabel(next.bodies);
  // A repeated label pairs nothing. Each of its bodies stays separate.
  const pairs: Array<{ previous?: RoutineBody; current?: RoutineBody }> = [...new Set([...oldBodies.keys(), ...newBodies.keys()])].flatMap(label => {
    const before = oldBodies.get(label) ?? [], after = newBodies.get(label) ?? [];
    return before.length > 1 || after.length > 1 ? [...before.map(body => ({ previous: body })), ...after.map(body => ({ current: body }))]
      : [{ previous: before[0], current: after[0] }];
  });
  const compared = old.available && next.available && !repeated ? pairs.map(pair => diffRoutineBody(
    pair.previous?.routine, pair.current?.routine, fbdSources(pair.previous, pair.current))) : undefined;
  const available = compared?.every(body => body.complete) ?? false;
  const editComparisons = pairs.map<RoutineEditComparison>((pair, position) => {
    const body = pair.current ?? pair.previous!;
    // The routine's own header already reports a changed description.
    const diff = available ? withBody(diffRoutineHeader(pair.previous?.routine, pair.current?.routine, ['type']), compared![position]) : undefined;
    return { ...(body.onlineEditType === undefined ? {} : { onlineEditType: body.onlineEditType }),
      ...(pair.previous ? { previousSourcePath: pair.previous.sourcePath, previous: pair.previous.routine } : {}),
      ...(pair.current ? { currentSourcePath: pair.current.sourcePath, current: pair.current.routine } : {}),
      state: available ? diff ? 'changed' : 'unchanged' : 'unavailable', diff };
  });
  if (!available) return { available, editComparisons, diff: withoutBody(header), unpairedFBD: compared !== undefined,
    reason: old.reason ?? next.reason ?? (repeated ? 'Edit body labels do not establish unique counterparts.' : 'Routine body comparison is unavailable.'),
    failed: [...(identifiable(old) ? [] : ['previous' as const]), ...(identifiable(next) ? [] : ['current' as const])] };
  if (pairs.length === 1 && editComparisons[0].onlineEditType === undefined) return { available, diff: withBody(header, compared![0]) };
  const changed = editComparisons.some(edit => edit.state === 'changed');
  return { available, editComparisons, diff: withBody({ ...header, editComparisons }, { changed, complete: true }) };
}

const linesToString = (lines: STLine[] | undefined) => (lines ?? []).map(line => line.text).join('\n');

/** Exported numbers change on insertion. Reserve unchanged sequence anchors first. */
function alignRungs(
  oldRungs: NormalizedRung[],
  newRungs: NormalizedRung[],
): RungAlignment {
  const oldLogic = oldRungs.map(rung => logicKey(rung.raw)), newLogic = newRungs.map(rung => logicKey(rung.raw));
  const oldKeys = oldRungs.map((rung, index) => JSON.stringify([oldLogic[index], rung.comment, rung.type]));
  const newKeys = newRungs.map((rung, index) => JSON.stringify([newLogic[index], rung.comment, rung.type]));
  const newKeySet = new Set(newKeys);
  // Metadata-only edits at the same logic positions need no sequence search.
  // Keep exact anchors when an unchanged full rung moved to another position.
  if (oldRungs.length === newRungs.length && oldLogic.every((logic, index) =>
    logic === newLogic[index] && (oldKeys[index] === newKeys[index] || !newKeySet.has(oldKeys[index])))) {
    return oldRungs.map((oldRung, index) => ({ oldRung, newRung: newRungs[index] }));
  }
  const anchors = oldKeys.some(key => newKeySet.has(key)) ? exactSequenceAnchors(oldKeys, newKeys) : [];
  const pairs: RungAlignment = [];
  let oldCursor = 0, newCursor = 0;
  const span = (oldEnd: number, newEnd: number) => {
    const oldStart = oldCursor, newStart = newCursor;
    const oldTokens = oldLogic.slice(oldCursor, oldEnd).map(logicTokens);
    const newTokens = newLogic.slice(newCursor, newEnd).map(logicTokens);
    const editCost = (i: number, j: number) => oldRungs[i].number - i !== newRungs[j].number - j
      ? Infinity : logicEditCost(oldTokens[i - oldStart], newTokens[j - newStart]);
    for (const pair of alignSequence(oldStart, oldEnd, newStart, newEnd, editCost, minimumEditCost)) {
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

/** Changes keep the alignment order. Old and new rung numbers cannot be sorted together. */
function diffRungs(alignment: RungAlignment): RungDiff[] {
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
    const rawChanged = !sameLogic(oldItem.raw, newItem.raw);
    const propertyChanges = diffProperties(oldItem, newItem, RUNG_PROPS);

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

  return diffs;
}
