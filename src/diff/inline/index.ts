export type {
  InlineDiffBranchLeg,
  InlineDiffBranchNode,
  InlineDiffInstructionNode,
  InlineDiffNode,
  InlineOperandTextChange,
  InlineDiffRungModel,
  InlineDiffState,
  InlineInstructionRenderMetadata,
  InlineTextChange,
} from './types';

export { classifyInstructionChange } from './classifyInstructionChange';

export { matchRungElements } from './matchRungElements';

export { buildInlineDiffModel } from './buildInlineDiffModel';
export type { BuildInlineDiffModelInput } from './buildInlineDiffModel';
