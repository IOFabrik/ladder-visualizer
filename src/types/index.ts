// ============================================================================
// Normalized Types (vendor-agnostic representation)
// ============================================================================

export type * from './normalized';

// ============================================================================
// Instructions
// ============================================================================

export type {
  Instruction, BranchGroup, RungElement, ParsedRung, RungSourceSpan, RungParseDiagnostic, RungToken,
  RungTokenKind,
} from './instructions';
export { isBranchGroup } from './instructions';

// ============================================================================
// Instruction Registry
// ============================================================================

export type { InstructionContext } from './instruction-registry';
export {
  globalInstructionRegistry, createInstructionRegistry, createEmptyInstructionRegistry, registerAOI,
  clearAOIs,
} from './instruction-registry';

// ============================================================================
// Theme Types
// ============================================================================

export type { LadderDiagramTheme } from './theme';

export {
  DEFAULT_THEME,
  DARK_THEME,
  mergeTheme,
} from './theme';
