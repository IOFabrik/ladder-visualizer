/**
 * L5X Diff Module — Domain-aware structured diffing for PLC controller data.
 *
 * Usage:
 * ```ts
 * import { diffControllers } from 'ladder-visualizer';
 * // or
 * import { diffControllers } from 'ladder-visualizer/diff';
 *
 * const diff = diffControllers(oldController, newController);
 * console.log(diff.summary.totalChanges);
 * ```
 */

// Core diff function
export { diffControllers } from './diffControllers';
export { diffDocuments } from './diffDocuments';
export { compareExplodedPreviews } from './compareExplodedPreviews';
export { compareExplodedPreviewRoutines } from './compareExplodedPreviewRoutines';
export { compareExplodedPreviewDeclarations } from './compareExplodedPreviewDeclarations';
export { compareExplodedPreviewProperties } from './compareExplodedPreviewProperties';
export type {
  ExplodedPreviewPropertyComparison, ExplodedPreviewPropertyComparisonSide, ExplodedPreviewPropertyCoverage, ExplodedPreviewPropertyDiff, ExplodedPreviewPropertyDifference,
} from './compareExplodedPreviewProperties';
export type {
  ExplodedPreviewDeclarationComparison, ExplodedPreviewDeclarationComparisonSide, ExplodedPreviewDeclarationCoverage, ExplodedPreviewDeclarationDiff,
} from './compareExplodedPreviewDeclarations';
export type {
  ExplodedPreviewRoutineComparison, ExplodedPreviewRoutineComparisonSide, ExplodedPreviewRoutineCoverage,
} from './compareExplodedPreviewRoutines';
export type { ExplodedPreviewComparison, AffectedPreviewRoutine, PreviewRoutineSide } from './compareExplodedPreviews';
export type { PreviewFileChange, PreviewFilePair, PreviewFileEvidence, PreviewFileDiagnostic } from './diffPreviewFiles';
export type {
  DocumentRevisionInput,
  DocumentRevision,
  DocumentDiff,
  DocumentComparisonLimit,
} from './diffDocuments';
export { diffEncodedData } from './diffEncodedData';
export { diffAttributes, type AttributeDiffRow } from './diffAttributes';
export type { EncodedDataChange } from './diffEncodedData';

// All diff types
export type {
  ChangeKind,
  Change,
  PropertyChange,
  ControllerInfoDiff,
  RungDiff,
  STDiff,
  RoutineDiff,
  ProgramDiff,
  ParameterDiff,
  TaskDiff,
  TagDiff,
  ProgramLocalTagDiff,
  DataTypeMemberDiff,
  DataTypeDiff,
  AOIDiff,
  AOIParameterDiff,
  AOILocalTagDiff,
  ModuleDiff,
  L5XDiff,
  L5XDiffSummary,
} from './types';

export type {
  InlineDiffBranchLeg,
  InlineDiffBranchNode,
  InlineDiffInstructionNode,
  InlineDiffNode,
  InlineDiffRungModel,
  InlineDiffState,
  InlineInstructionRenderMetadata,
  InlineTextChange,
} from './inline';

export type {
  BuildInlineDiffModelInput,
  InlineDiffElementMatch,
  InlineDiffElementMatchKind,
  InstructionChangeClassification,
} from './inline';

export {
  buildInlineDiffModel,
  classifyInstructionChange,
  getInstructionRenderMetadata,
  matchRungElements,
} from './inline';

// Matching utilities (useful for custom diffing or testing)
export { matchByKey, matchByNumericKey, diffProperties, valuesEqual } from './matching';

export { diffFBD } from './diffFBD';
export type { FBDDiff, FBDSheetDiff, FBDItemDiff, FBDPropertyChange, FBDChangeCategory, FBDDiffDiagnostic } from './diffFBD';
