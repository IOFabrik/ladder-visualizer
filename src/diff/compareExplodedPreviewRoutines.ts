import type { ExplodedPreviewRoutineResult } from '../parsers/exploded-preview/load-exploded-preview-routine';
import type { PreviewDiagnostic } from '../parsers/exploded-preview/inventory';
import type { RoutineDiff } from './types';
import { diffRoutines } from './diffControllers';

/** Absence means this routine is absent from a verified, usable owner index. */
export type ExplodedPreviewRoutineComparisonSide =
  | { readonly kind: 'loaded'; readonly result: ExplodedPreviewRoutineResult }
  | { readonly kind: 'absent' }
  | { readonly kind: 'unavailable' };

export type ExplodedPreviewRoutineCoverage = 'available' | 'absent' | 'unavailable';

export interface ExplodedPreviewRoutineComparison {
  /** A usable comparison of this selected item, never whole-project equivalence. */
  readonly available: boolean;
  readonly routineDiffs: RoutineDiff[];
  /** Retained independently so each side keeps its original paths and instruction context. */
  readonly previous: ExplodedPreviewRoutineComparisonSide;
  readonly current: ExplodedPreviewRoutineComparisonSide;
  readonly diagnostics: readonly PreviewDiagnostic[];
  readonly coverage: {
    readonly previous: ExplodedPreviewRoutineCoverage;
    readonly current: ExplodedPreviewRoutineCoverage;
  };
}

function coverage(side: ExplodedPreviewRoutineComparisonSide): ExplodedPreviewRoutineCoverage {
  if (side.kind !== 'loaded') return side.kind;
  const routine = side.result.routine;
  if (!routine || !['RLL', 'ST', 'FBD'].includes(routine.type)
    || routine.type === 'ST' && routine.stContent === undefined
    || routine.type === 'FBD' && routine.fbd === undefined) return 'unavailable';
  return 'available';
}

/**
 * Compare one selected routine using the existing normalized routine engine.
 * The caller authenticates both captures and matches owner scope before loading.
 * A missing capture or failed load must use unavailable, not absent.
 */
export function compareExplodedPreviewRoutines(
  previous: ExplodedPreviewRoutineComparisonSide,
  current: ExplodedPreviewRoutineComparisonSide,
): ExplodedPreviewRoutineComparison {
  const previousCoverage = coverage(previous);
  const currentCoverage = coverage(current);
  const available = previousCoverage !== 'unavailable' && currentCoverage !== 'unavailable'
    && (previousCoverage === 'available' || currentCoverage === 'available');
  return {
    available,
    routineDiffs: available ? diffRoutines(
      previous.kind === 'loaded' && previous.result.routine ? [previous.result.routine] : [],
      current.kind === 'loaded' && current.result.routine ? [current.result.routine] : [],
    ) : [],
    previous,
    current,
    diagnostics: [
      ...(previous.kind === 'loaded' ? previous.result.diagnostics : []),
      ...(current.kind === 'loaded' ? current.result.diagnostics : []),
    ],
    coverage: { previous: previousCoverage, current: currentCoverage },
  };
}
