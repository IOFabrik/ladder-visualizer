import type { NormalizedRoutine, NormalizedRung, NormalizedRoutineType } from '../types';
import { parseRungDetailed, type RungInstructionContext } from './rung-parser';

/**
 * A routine with raw rung strings (for parsing)
 */
interface RawRoutine {
  name: string;
  type: string;
  rungs: string[];
}

/**
 * Parse a raw routine (with string rungs) into a NormalizedRoutine with instructions.
 *
 * @param routine - Raw routine with string rungs
 * @returns NormalizedRoutine with parsed instructions
 */
export function parseRoutine(routine: RawRoutine, context?: RungInstructionContext): NormalizedRoutine {
  const rungs: NormalizedRung[] = routine.rungs.map((rawRung, index) => {
    const parsed = parseRungDetailed(rawRung, context);
    return {
      number: index,
      raw: rawRung,
      instructions: parsed.instructions,
      elements: parsed.elements,
      diagnostics: parsed.diagnostics,
      comment: undefined,
    };
  });

  return {
    name: routine.name,
    type: routine.type as NormalizedRoutineType,
    rungs,
    description: undefined,
  };
}

/**
 * Parse all routines.
 *
 * @param routines - Array of raw routines
 * @returns Array of NormalizedRoutines
 */
export function parseRoutines(routines: RawRoutine[], context?: RungInstructionContext): NormalizedRoutine[] {
  return routines.map(routine => parseRoutine(routine, context));
}
