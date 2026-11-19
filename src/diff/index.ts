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
 * console.log(diff.controllerInfo.changes);
 * ```
 */

// Core diff function
export { diffControllers } from './diffControllers';
export { diffDocuments } from './diffDocuments';
export { compareExplodedPreviews } from './compareExplodedPreviews';
export { prepareBoundedPreviewComparison } from './prepareBoundedPreviewComparison';
export type { BoundedPreviewRevisionInput, BoundedPreviewSelection, BoundedPreviewItem, BoundedPreviewRevision,
  BoundedPreviewState, BoundedPreviewDiagnostic, BoundedPreviewSubject, BoundedPreviewValue, BoundedPreviewDetailEntry, BoundedPreviewDetail,
  BoundedPreviewComparison, PrepareBoundedPreviewComparisonInput } from './prepareBoundedPreviewComparison';
export type { ExplodedPreviewComparison, AffectedPreviewRoutine, PreviewRoutineSide, GitPreviewFileChange,
  PreviewFileSubject, PreviewSubjectSide, PreviewResourcePair } from './compareExplodedPreviews';
export type { PreviewFileChange, PreviewFilePair, PreviewFileEvidence, PreviewFileDiagnostic } from './diffPreviewFiles';
export { diffPreviewFiles } from './diffPreviewFiles';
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
  RoutineEditComparison,
  CorrespondenceIssue,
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
export type { FBDDiff, FBDSheetDiff, FBDItemDiff, FBDPropertyChange, FBDChangeCategory, FBDDiffDiagnostic, FBDDirectSources } from './diffFBD';
