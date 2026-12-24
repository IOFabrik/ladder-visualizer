import { useMemo } from 'react';
import type { InlineDiffRungModel } from '../../diff';
import { measureRung, placeRung, RUNG_NUMBER_WIDTH } from '../../layout/rungLayout';
import { mergeTheme, type InstructionContext, type LadderDiagramTheme } from '../../types';
import { RungDrawing } from './RungDrawing';

export interface InlineDiffRungProps {
  /** From `buildInlineDiffModel` for two versions, or from `buildRungModel` for one. */
  model: InlineDiffRungModel;
  /** Available width with the rung number. A rung that needs more room is wider. */
  width?: number;
  theme?: LadderDiagramTheme;
  instructionContext?: InstructionContext;
}

/** One rung at its own height, with its number and its changes. */
export function InlineDiffRung({ model, width = 0, theme: themeOverride, instructionContext }: InlineDiffRungProps) {
  const theme = useMemo(() => mergeTheme(themeOverride), [themeOverride]);
  const measured = useMemo(() => measureRung(model, instructionContext), [model, instructionContext]);
  const layout = useMemo(() => placeRung(measured, width - RUNG_NUMBER_WIDTH), [measured, width]);
  const { height } = layout, totalWidth = layout.width + RUNG_NUMBER_WIDTH;
  return (
    <svg width={totalWidth} height={height} viewBox={`0 0 ${totalWidth} ${height}`} style={{ fontFamily: 'var(--lv-font-family)' }}
      role="img" aria-label={`Rung ${model.rungNumber}, ${model.rungState}`}
      data-inline-diff-rung={model.rungNumber} data-state={model.rungState}>
      <rect width={totalWidth} height={height} fill={theme.rowEvenBg} />
      <rect width={RUNG_NUMBER_WIDTH} height={height} fill={theme.rungNumberBg} />
      <text x={RUNG_NUMBER_WIDTH / 2} y={height / 2 + 4} textAnchor="middle" fontSize="11" fill={theme.rungNumberColor}>
        {model.rungNumber}
      </text>
      <g transform={`translate(${RUNG_NUMBER_WIDTH} 0)`}><RungDrawing layout={layout} theme={theme} /></g>
    </svg>
  );
}
