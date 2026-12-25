import type { NormalizedRoutine, NormalizedRoutineBody } from './types';

/** Every body of a routine in export order: its online edits, or else the only body, which the routine holds itself. */
export const routineBodies = (routine: NormalizedRoutine): readonly NormalizedRoutineBody[] => routine.editBodies ?? [routine];

/** The body that a routine shows: the one without an edit type, or else the original, or else the first. */
export const shownBody = (bodies: readonly NormalizedRoutineBody[]): NormalizedRoutineBody | undefined =>
  bodies.find(body => body.onlineEditType === undefined) ?? bodies.find(body => body.onlineEditType === 'Original') ?? bodies[0];

/** What a routine does not show completely, in messages that start with the given name of the routine. */
export function routineNotices(routine: NormalizedRoutine, name: string) {
  const bodies = routineBodies(routine), shown = shownBody(bodies);
  const hidden = bodies.filter(body => body !== shown).map(body => body.onlineEditType || 'no edit type');
  return {
    hiddenEdits: hidden.length ? `${name} has online edits. These bodies are not shown: ${hidden.join(', ')}.` : undefined,
    unreadableRungs: bodies.flatMap(({ onlineEditType, rungs }, bodyIndex) => rungs.flatMap(({ number, diagnostics }, rungIndex) => diagnostics?.length ? [{
      bodyIndex, rungIndex,
      message: `${name}${onlineEditType === undefined ? '' : ` (${onlineEditType})`} rung ${number} cannot be read completely. ${diagnostics[0].message}`,
    }] : [])),
  };
}
