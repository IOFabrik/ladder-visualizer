import type { InlineOperandTextChange, InlineTextChange } from '../diff/inline';
import type { RLLPresentation, RLLPresentationRow } from '../rll';
import { textWidth } from './text';

export const BOX_LINE_HEIGHT = 16;
export const BOX_CONNECTOR_LENGTH = 10;
const BOX_CONTENT_TOP = BOX_LINE_HEIGHT * 2 + 8;
const CHANGED_ROW_HEIGHT = 30;
const MEMBER_REFERENCE_HEIGHT = 14;
const PADDING = 10;

export interface BoxRowLayout extends RLLPresentationRow {
  top: number;
  /** Top of the line with the proven member reference. */
  memberTop: number;
  change?: InlineTextChange;
}

export interface BoxLayout {
  width: number;
  height: number;
  rows: BoxRowLayout[];
}

/** Place the rows of a boxed instruction. A changed row shows its old value above its new value. */
export function measureBox(
  mnemonic: string,
  presentation: RLLPresentation,
  changes: readonly InlineOperandTextChange[] = [],
): BoxLayout {
  let top = BOX_CONTENT_TOP;
  let content = Math.max(textWidth(presentation.displayName), textWidth(mnemonic) + 20);
  const rows = presentation.rows.map((row): BoxRowLayout => {
    const change = changes.find(({ operandIndex }) => operandIndex === row.sourceIndex)?.change;
    const value = change ? Math.max(textWidth(change.oldText), textWidth(change.newText)) : textWidth(row.value);
    content = Math.max(content, textWidth(row.label) + value + 20, textWidth(row.memberReference ?? ''));
    const memberTop = top + (change ? CHANGED_ROW_HEIGHT : BOX_LINE_HEIGHT);
    const placed = { ...row, top, memberTop, change };
    top = memberTop + (row.memberReference ? MEMBER_REFERENCE_HEIGHT : 0);
    return placed;
  });
  return {
    width: Math.max(120, content + PADDING * 2) + BOX_CONNECTOR_LENGTH * 2,
    height: Math.max(top, BOX_CONTENT_TOP + BOX_LINE_HEIGHT) + PADDING,
    rows,
  };
}
