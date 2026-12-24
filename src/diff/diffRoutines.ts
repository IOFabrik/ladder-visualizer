import { logicKey, sameLogic } from '../names';
import type { NormalizedRoutine, NormalizedRung, STLine } from '../types';
import type { CorrespondenceIssue, RoutineDiff, RungDiff } from './types';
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
  return withBody(diffRoutineHeader(oldRoutine, newRoutine), diffRoutineBody(oldRoutine, newRoutine));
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
