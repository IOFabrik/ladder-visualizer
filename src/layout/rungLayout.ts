import type {
  InlineDiffInstructionNode, InlineDiffNode, InlineDiffRungModel, InlineDiffState, InlineOperandTextChange,
} from '../diff/inline';
import type { RLLInstructionBinding } from '../rll';
import type { Instruction, InstructionContext, NormalizedRung, RungElement } from '../types';
import { isBranchGroup } from '../types';
import { measureBox, type BoxLayout } from './boxLayout';
import { getInstructionBinding } from '../rll/instructionPresentation';
import { textWidth, wrapText } from './text';

export const RUNG_NUMBER_WIDTH = 30;
export const RAIL_WIDTH = 4;
export const BRANCH_CONNECTOR_WIDTH = 10;
export const SYMBOL_WIDTH = 30;
export const SYMBOL_HEIGHT = 20;
export const COMMENT_LINE_HEIGHT = 16;
const COMMENT_GAP = 8;
const MIN_HALF_HEIGHT = 40;
const RUNG_PADDING = 15;
/** Wire between a rail and the nearest instruction. */
const RAIL_GAP = 15;
/** Wire between the conditions and the operations at the right rail. */
const OPERATION_GAP = 40;
const BRANCH_GAP = 5;
const LABEL_HEIGHT = 18;
const CHANGED_LABEL_HEIGHT = 30;
const LABEL_PADDING = 10;

/** Room that something needs beside its wire. */
interface Extent {
  width: number;
  above: number;
  below: number;
}

export interface InstructionLayout extends Extent {
  kind: 'instruction';
  state: InlineDiffState;
  /** Distance from the start of the row that holds this part. */
  x: number;
  instruction: Instruction;
  binding: RLLInstructionBinding;
  /** Changed operand texts, by source position. */
  changes: readonly InlineOperandTextChange[];
  /** Rows of a boxed instruction. Contacts and coils have none. */
  box?: BoxLayout;
}

export interface BranchLegLayout extends RowLayout {
  state: InlineDiffState;
  /** Distance of this leg's wire below the wire of the branch. */
  wire: number;
}

export interface BranchLayout extends Extent {
  kind: 'branch';
  state: InlineDiffState;
  x: number;
  legs: BranchLegLayout[];
}

export type PartLayout = InstructionLayout | BranchLayout;

export interface RowLayout extends Extent {
  parts: PartLayout[];
}

/** The part of a rung layout that does not depend on the width of the diagram. */
export interface MeasuredRung {
  model: InlineDiffRungModel;
  conditions: RowLayout;
  /** The final run of operations, which is drawn against the right rail. */
  operations: RowLayout;
  /** Smallest width that holds both rails and all instructions, without the rung number. */
  minWidth: number;
}

export interface RungCommentBlock {
  state: 'unchanged' | 'removed' | 'added';
  top: number;
  lines: string[];
}

export interface RungLayout extends MeasuredRung {
  width: number;
  height: number;
  /** Distance of the main wire from the top of the rung. */
  wire: number;
  comment: RungCommentBlock[];
}

type Unplaced = Omit<InstructionLayout, 'x'> | Omit<BranchLayout, 'x'>;

function measureInstruction(
  instruction: Instruction,
  state: InlineDiffState,
  changes: readonly InlineOperandTextChange[],
  context?: InstructionContext,
): Unplaced {
  const binding = getInstructionBinding(instruction, context);
  const { presentation } = binding;
  const part = { kind: 'instruction', state, instruction, binding, changes } as const;
  if (presentation.symbolType === 'box') {
    const box = measureBox(instruction.mnemonic, presentation, changes);
    return { ...part, box, width: box.width, above: box.height / 2, below: box.height / 2 };
  }
  const change = changes.find(({ operandIndex }) => operandIndex === 0)?.change;
  const labels = change ? [change.oldText, change.newText] : [presentation.rows[0]?.value ?? ''];
  const label = Math.max(...labels.map(textWidth));
  return {
    ...part,
    width: Math.max(SYMBOL_WIDTH, label + LABEL_PADDING * 2),
    above: SYMBOL_HEIGHT / 2 + (change ? CHANGED_LABEL_HEIGHT : label ? LABEL_HEIGHT : 0),
    below: SYMBOL_HEIGHT / 2,
  };
}

const currentInstruction = (node: InlineDiffInstructionNode) =>
  node.instruction ?? node.newInstruction ?? node.oldInstruction;

/** A replaced instruction becomes two parts: the old one, then the new one. */
function measureNode(node: InlineDiffNode, context?: InstructionContext): Unplaced[] {
  if (node.kind === 'branch') return [measureBranch(node.state, node.legs, context)];
  if (node.state === 'replaced') {
    return ([[node.oldInstruction, 'removed'], [node.newInstruction, 'added']] as const)
      .flatMap(([instruction, state]) => instruction ? [measureInstruction(instruction, state, [], context)] : []);
  }
  const instruction = currentInstruction(node);
  const changes = node.state !== 'text-modified' ? []
    : node.labelChange ? [{ operandIndex: 0, change: node.labelChange }]
    : node.operandTextChanges?.length ? node.operandTextChanges
    : node.textChange && node.changedOperandIndex !== undefined
      ? [{ operandIndex: node.changedOperandIndex, change: node.textChange }] : [];
  return instruction ? [measureInstruction(instruction, node.state, changes, context)] : [];
}

/** Put parts next to each other on one wire. */
function measureRow(nodes: readonly InlineDiffNode[], context?: InstructionContext): RowLayout {
  let width = 0, above = 0, below = 0;
  const parts = nodes.flatMap(node => measureNode(node, context)).map((part): PartLayout => {
    const x = width;
    width += part.width;
    above = Math.max(above, part.above);
    below = Math.max(below, part.below);
    return { ...part, x };
  });
  return { parts, width, above, below };
}

function measureBranch(
  state: InlineDiffState,
  legs: readonly { state: InlineDiffState; nodes: readonly InlineDiffNode[] }[],
  context?: InstructionContext,
): Unplaced {
  let wire = 0, below = 0;
  const placed = legs.map((leg, index): BranchLegLayout => {
    const row = measureRow(leg.nodes, context);
    // An empty leg is only a wire. It gets the room of a contact, so that its neighbours keep their distance.
    if (row.parts.length === 0) {
      row.above = SYMBOL_HEIGHT / 2 + LABEL_HEIGHT;
      row.below = SYMBOL_HEIGHT / 2;
    }
    if (index > 0) wire += below + BRANCH_GAP + row.above;
    below = row.below;
    return { ...row, state: leg.state, wire };
  });
  return {
    kind: 'branch',
    state,
    legs: placed,
    width: placed.length === 0 ? 0 : Math.max(...placed.map(leg => leg.width)) + 2 * BRANCH_CONNECTOR_WIDTH,
    above: placed[0]?.above ?? 0,
    below: wire + below,
  };
}

function isOperation(node: InlineDiffNode, context?: InstructionContext): boolean {
  if (node.kind === 'branch') {
    return node.legs.every(leg => leg.nodes.length > 0 && leg.nodes.every(child => isOperation(child, context)));
  }
  const instruction = currentInstruction(node);
  if (!instruction) return false;
  const { category } = getInstructionBinding(instruction, context).presentation;
  return category !== 'input' && category !== 'compare';
}

/** Measure a rung once. `placeRung` then fits it to any width. */
export function measureRung(model: InlineDiffRungModel, context?: InstructionContext): MeasuredRung {
  // Position is execution order: an operation that is followed by a condition stays in place.
  let start = model.nodes.length;
  while (start > 0 && isOperation(model.nodes[start - 1], context)) start -= 1;
  const conditions = measureRow(model.nodes.slice(0, start), context);
  const operations = measureRow(model.nodes.slice(start), context);
  return {
    model,
    conditions,
    operations,
    minWidth: 2 * (RAIL_WIDTH + RAIL_GAP) + conditions.width + OPERATION_GAP + operations.width,
  };
}

/** Fit a measured rung to a width. A rung that needs more room keeps its own width. */
export function placeRung(measured: MeasuredRung, availableWidth = 0): RungLayout {
  const { model, conditions, operations } = measured;
  const width = Math.max(measured.minWidth, availableWidth);
  const texts: [RungCommentBlock['state'], string][] = model.commentChange
    ? [['removed', model.commentChange.oldText], ['added', model.commentChange.newText]]
    : [['unchanged', model.comment ?? '']];
  let top = 0;
  const comment = texts.flatMap(([state, text]): RungCommentBlock[] => {
    const lines = wrapText(text, width - 2 * (RAIL_WIDTH + RAIL_GAP));
    if (lines.length === 0) return [];
    const block = { state, top, lines };
    top += lines.length * COMMENT_LINE_HEIGHT;
    return [block];
  });
  if (comment.length > 0) top += COMMENT_GAP;
  const side = (extent: number) => Math.max(MIN_HALF_HEIGHT, extent + RUNG_PADDING);
  const wire = top + side(Math.max(conditions.above, operations.above));
  return { ...measured, width, comment, wire, height: wire + side(Math.max(conditions.below, operations.below)) };
}

/** Lay out one rung. `width` and `minWidth` do not include the rung number. */
export const layoutRung = (model: InlineDiffRungModel, width?: number, context?: InstructionContext): RungLayout =>
  placeRung(measureRung(model, context), width);

/** Where the two rows start. The rest of the wire is drawn around them. */
export const rowStarts = ({ width, operations }: RungLayout) => ({
  conditions: RAIL_WIDTH + RAIL_GAP,
  operations: width - RAIL_WIDTH - RAIL_GAP - operations.width,
});

/** A rung in which no instruction changed. The state only colors the whole rung. */
export function buildRungModel(
  rung: NormalizedRung,
  rungState: 'unchanged' | 'added' | 'removed' = 'unchanged',
): InlineDiffRungModel {
  const node = (element: RungElement, id: string): InlineDiffNode => isBranchGroup(element)
    ? {
      kind: 'branch', id, state: 'unchanged',
      legs: element.branches.map((leg, index) => ({
        id: `${id}/leg:${index}`, state: 'unchanged', isEmpty: leg.length === 0,
        nodes: leg.map((child, position) => node(child, `${id}/leg:${index}/seq:${position}`)),
      })),
    }
    : { kind: 'instruction', id, state: 'unchanged', instruction: element };
  return {
    rungNumber: rung.number,
    rungState,
    comment: rung.comment,
    nodes: rung.elements.map((element, position) => node(element, `rung:${rung.number}/seq:${position}`)),
    hasStructuralChanges: rungState !== 'unchanged',
    hasTextOnlyChanges: false,
  };
}
