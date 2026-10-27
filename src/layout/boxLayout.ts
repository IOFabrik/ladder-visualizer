import type { InstructionContext } from '../types';
import type { RLLInstructionBinding, RLLPresentation, RLLPresentationRow } from '../rll';
import { getInstructionPresentation } from './instructionPresentation';

export const BOX_LINE_HEIGHT = 16;
export const BOX_CONNECTOR_LENGTH = 10;
export const BOX_CONTENT_TOP = BOX_LINE_HEIGHT * 2 + 8;
const CHAR_WIDTH = 7;
const PADDING = 10;
const MEMBER_REFERENCE_HEIGHT = 14;

export interface BoxDimensions {
  width: number;
  height: number;
  centerY: number;
}

export interface BoxRowLayout extends RLLPresentationRow {
  rowTop: number;
  rowHeight: number;
  baselineY: number;
  memberBaselineY?: number;
}

/** Row height overrides are keyed by source argument position, never display order. */
export function getBoxRows(
  presentation: RLLPresentation,
  operandRowHeights?: readonly number[],
): BoxRowLayout[] {
  let rowTop = BOX_CONTENT_TOP;
  return presentation.rows.map((row) => {
    const valueHeight = Math.max(BOX_LINE_HEIGHT, operandRowHeights?.[row.sourceIndex] ?? BOX_LINE_HEIGHT);
    const rowHeight = valueHeight + (row.memberReference ? MEMBER_REFERENCE_HEIGHT : 0);
    const result: BoxRowLayout = {
      ...row,
      rowTop,
      rowHeight,
      baselineY: rowTop + 12,
      memberBaselineY: row.memberReference ? rowTop + valueHeight + 10 : undefined,
    };
    rowTop += rowHeight;
    return result;
  });
}

export function calculateBoundBoxDimensions(
  mnemonic: string,
  presentation: RLLPresentation,
  operandRowHeights?: readonly number[],
): BoxDimensions {
  let maxContentWidth = Math.max(presentation.displayName.length * CHAR_WIDTH, mnemonic.length * CHAR_WIDTH + 20);
  for (const row of presentation.rows) {
    maxContentWidth = Math.max(maxContentWidth, (row.label.length + row.value.length) * CHAR_WIDTH + 20);
    if (row.memberReference) {
      maxContentWidth = Math.max(maxContentWidth, row.memberReference.length * CHAR_WIDTH);
    }
  }
  const rows = getBoxRows(presentation, operandRowHeights);
  const contentHeight = Math.max(BOX_LINE_HEIGHT, rows.reduce((total, row) => total + row.rowHeight, 0)) + PADDING;
  const height = BOX_CONTENT_TOP + contentHeight;
  return {
    width: Math.max(120, maxContentWidth + PADDING * 2) + BOX_CONNECTOR_LENGTH * 2,
    height,
    centerY: height / 2,
  };
}

/** Compatibility adapter for direct BoxSymbol measurement callers. */
export function calculateBoxDimensions(
  mnemonic: string,
  operands: string[],
  operandRowHeights?: number[],
  instructionContext?: InstructionContext,
  binding?: RLLInstructionBinding,
): BoxDimensions {
  return calculateBoundBoxDimensions(
    mnemonic,
    getInstructionPresentation({ mnemonic, operands, binding }, instructionContext),
    operandRowHeights,
  );
}
