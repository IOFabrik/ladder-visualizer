/** Compares two L5X documents or two preview folders. */

export { diffControllers } from './diffControllers';
export { diffDocuments } from './diffDocuments';
export { prepareBoundedPreviewComparison } from './prepareBoundedPreviewComparison';
export type {
  BoundedPreviewRevisionInput, BoundedPreviewItem, BoundedPreviewSubject, BoundedPreviewValue,
  BoundedPreviewDetailEntry, BoundedPreviewDetail, BoundedPreviewComparison,
} from './prepareBoundedPreviewComparison';
export type { DocumentRevisionInput, DocumentDiff } from './diffDocuments';
export { diffAttributes } from './diffAttributes';

export type {
  ChangeKind, GitPreviewFileChange, PreviewResourcePair, PropertyChange, RungDiff, RoutineDiff,
  CorrespondenceIssue, ProgramDiff, ParameterDiff, TaskDiff, TagDiff, ProgramLocalTagDiff,
  DataTypeMemberDiff, AOIDiff, L5XDiff,
} from './types';

export type { BuildInlineDiffModelInput, InlineDiffRungModel } from './inline';

export { buildInlineDiffModel, classifyInstructionChange, matchRungElements } from './inline';

export { valuesEqual } from './matching';

export { diffFBD } from './diffFBD';
