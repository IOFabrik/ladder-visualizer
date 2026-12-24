import type { RungDiff } from '../types';
import type { NormalizedRung, RungElement, BranchGroup, Instruction } from '../../types';
import { isBranchGroup } from '../../types';
import { matchRungElements } from './matchRungElements';
import { classifyInstructionChange, getInstructionRenderMetadata } from './classifyInstructionChange';
import { alignSequence, logicEditCost, logicTokens } from '../sequence-alignment';
import type {
  InlineDiffBranchLeg,
  InlineDiffBranchNode,
  InlineDiffInstructionNode,
  InlineDiffNode,
  InlineDiffRungModel,
  InlineDiffState,
} from './types';

export type BuildInlineDiffModelInput =
  | { rungDiff: RungDiff }
  | { oldRung?: NormalizedRung; newRung?: NormalizedRung; rungNumber?: number };

interface BuildNodeResult {
  nodes: InlineDiffNode[];
  hasStructuralChanges: boolean;
  hasTextOnlyChanges: boolean;
}

function buildInstructionNode(
  instruction: Instruction,
  id: string,
  state: 'added' | 'removed',
): InlineDiffInstructionNode {
  const renderMetadata = getInstructionRenderMetadata(instruction);

  return {
    kind: 'instruction',
    id,
    state,
    instruction,
    oldInstruction: state === 'removed' ? instruction : undefined,
    newInstruction: state === 'added' ? instruction : undefined,
    renderMetadata,
    oldRenderMetadata: state === 'removed' ? renderMetadata : undefined,
    newRenderMetadata: state === 'added' ? renderMetadata : undefined,
  };
}

function buildSingleSidedNode(element: RungElement, id: string, state: 'added' | 'removed'): InlineDiffNode {
  if (!isBranchGroup(element)) return buildInstructionNode(element, id, state);
  return state === 'added' ? buildBranchNode(undefined, element, id) : buildBranchNode(element, undefined, id);
}

function deriveBranchState(legs: InlineDiffBranchLeg[]): InlineDiffState {
  if (legs.some((leg) => leg.state === 'added' || leg.state === 'removed' || leg.state === 'replaced')) {
    return 'replaced';
  }

  if (legs.some((leg) => leg.state === 'text-modified')) {
    return 'text-modified';
  }

  return 'unchanged';
}

/** Pair legs by their logic, so that an inserted or deleted leg leaves its neighbours alone. */
function alignLegs(oldLegs: RungElement[][], newLegs: RungElement[][]) {
  const logic = (leg: RungElement[]): unknown[] => leg.map((element) =>
    isBranchGroup(element) ? element.branches.map(logic) : [element.mnemonic, ...element.operands]);
  const describe = (leg: RungElement[]) => {
    const text = JSON.stringify(logic(leg));
    return { text, tokens: logicTokens(text) };
  };
  const before = oldLegs.map(describe), after = newLegs.map(describe);
  return alignSequence(0, before.length, 0, after.length, (i, j) =>
    before[i].text === after[j].text ? 0 : logicEditCost(before[i].tokens, after[j].tokens));
}

function buildBranchNode(
  oldBranch: BranchGroup | undefined,
  newBranch: BranchGroup | undefined,
  id: string,
): InlineDiffBranchNode {
  const oldLegs = oldBranch?.branches ?? [], newLegs = newBranch?.branches ?? [];
  const legs = alignLegs(oldLegs, newLegs).map(({ oldIndex, newIndex }, index): InlineDiffBranchLeg => {
    const legId = `${id}/leg:${index}`;
    if (oldIndex !== undefined && newIndex !== undefined) {
      const result = buildNodes(oldLegs[oldIndex], newLegs[newIndex], legId);
      return {
        id: legId,
        state: result.hasStructuralChanges ? 'replaced' : result.hasTextOnlyChanges ? 'text-modified' : 'unchanged',
        nodes: result.nodes,
        isEmpty: oldLegs[oldIndex].length === 0 && newLegs[newIndex].length === 0,
      };
    }
    const state = newIndex === undefined ? 'removed' : 'added';
    const elements = newIndex === undefined ? oldLegs[oldIndex!] : newLegs[newIndex];
    return {
      id: legId,
      state,
      nodes: elements.map((element, position) => buildSingleSidedNode(element, `${legId}/seq:${position}`, state)),
      isEmpty: elements.length === 0,
    };
  });

  return {
    kind: 'branch',
    id,
    state: oldBranch && newBranch ? deriveBranchState(legs) : newBranch ? 'added' : 'removed',
    legs,
  };
}

function buildNodes(
  oldElements: RungElement[],
  newElements: RungElement[],
  parentPath: string,
): BuildNodeResult {
  const matches = matchRungElements(oldElements, newElements, parentPath);
  const nodes: InlineDiffNode[] = [];
  let hasStructuralChanges = false;
  let hasTextOnlyChanges = false;

  for (const match of matches) {
    switch (match.kind) {
      case 'instruction': {
        const result = classifyInstructionChange(
          match.oldElement as Instruction,
          match.newElement as Instruction,
        );

        nodes.push({
          kind: 'instruction',
          id: match.id,
          state: result.state,
          instruction: result.instruction,
          oldInstruction: result.oldInstruction,
          newInstruction: result.newInstruction,
          textChange: result.textChange,
          changedOperandIndex: result.changedOperandIndex,
          operandTextChanges: result.operandTextChanges,
          labelChange: result.labelChange,
          renderMetadata: result.renderMetadata,
          oldRenderMetadata: result.oldRenderMetadata,
          newRenderMetadata: result.newRenderMetadata,
        });
        hasStructuralChanges ||= result.hasStructuralChange;
        hasTextOnlyChanges ||= result.hasTextOnlyChange;
        break;
      }
      case 'branch': {
        const node = buildBranchNode(match.oldElement as BranchGroup, match.newElement as BranchGroup, match.id);
        nodes.push(node);
        hasStructuralChanges ||= node.state === 'replaced' || node.state === 'added' || node.state === 'removed';
        hasTextOnlyChanges ||= node.state === 'text-modified';
        break;
      }
      case 'added':
      case 'removed': {
        nodes.push(buildSingleSidedNode((match.newElement ?? match.oldElement) as RungElement, match.id, match.kind));
        hasStructuralChanges = true;
        break;
      }
      case 'mismatch': {
        nodes.push(
          buildSingleSidedNode(match.oldElement as RungElement, `${match.id}/old`, 'removed'),
          buildSingleSidedNode(match.newElement as RungElement, `${match.id}/new`, 'added'),
        );
        hasStructuralChanges = true;
        break;
      }
    }
  }

  return {
    nodes,
    hasStructuralChanges,
    hasTextOnlyChanges,
  };
}

function normalizeInput(input: BuildInlineDiffModelInput): {
  oldRung?: NormalizedRung;
  newRung?: NormalizedRung;
  rungNumber: number;
} {
  if ('rungDiff' in input) {
    return {
      oldRung: input.rungDiff.oldRung,
      newRung: input.rungDiff.newRung,
      rungNumber: input.rungDiff.rungNumber,
    };
  }

  return {
    oldRung: input.oldRung,
    newRung: input.newRung,
    rungNumber: input.rungNumber ?? input.newRung?.number ?? input.oldRung?.number ?? 0,
  };
}

export function buildInlineDiffModel(input: BuildInlineDiffModelInput): InlineDiffRungModel {
  const { oldRung, newRung, rungNumber } = normalizeInput(input);
  const oldElements = oldRung?.elements ?? [];
  const newElements = newRung?.elements ?? [];
  const result = buildNodes(oldElements, newElements, `rung:${rungNumber}`);

  const oldComment = oldRung?.comment ?? '';
  const newComment = newRung?.comment ?? '';
  const commentChange = oldComment !== newComment
    ? { oldText: oldComment, newText: newComment }
    : undefined;

  let rungState: InlineDiffRungModel['rungState'] = 'unchanged';
  if (!oldRung && newRung) {
    rungState = 'added';
  } else if (oldRung && !newRung) {
    rungState = 'removed';
  } else if (result.hasStructuralChanges || result.hasTextOnlyChanges || commentChange) {
    rungState = 'modified';
  }

  return {
    rungNumber,
    rungState,
    comment: newRung?.comment ?? oldRung?.comment,
    commentChange,
    nodes: result.nodes,
    hasStructuralChanges: rungState === 'added' || rungState === 'removed' || result.hasStructuralChanges,
    hasTextOnlyChanges: result.hasTextOnlyChanges || Boolean(commentChange),
  };
}