import type { ReactNode } from 'react';
import type { InstructionContext } from '../../types';
import type { RLLInstructionBinding } from '../../rll';
import { getInstructionBinding } from '../../layout/instructionPresentation';
import { BOX_LINE_HEIGHT, BOX_CONNECTOR_LENGTH, calculateBoundBoxDimensions, getBoxRows } from '../../layout/boxLayout';
import type { BoxThemeProps } from '../../types/theme';
import { DEFAULT_THEME } from '../../types/theme';
import { InstructionDiagnosticMarker } from './InstructionDiagnosticMarker';

export { BOX_LINE_HEIGHT, BOX_CONNECTOR_LENGTH, calculateBoxDimensions } from '../../layout/boxLayout';
export type { BoxDimensions } from '../../layout/boxLayout';

const LINE_HEIGHT = BOX_LINE_HEIGHT;
const CONNECTOR_LENGTH = BOX_CONNECTOR_LENGTH;

export interface BoxSymbolProps extends BoxThemeProps {
  mnemonic: string;
  operands: string[];
  energized?: boolean;
  operandRowHeights?: number[];
  /** Expanded diff rows can require more width than the current raw argument text. */
  minimumWidth?: number;
  /** Controller-scoped metadata used to label AOI operands */
  instructionContext?: InstructionContext;
  /** Binding already resolved against the instruction's source controller. */
  binding?: RLLInstructionBinding;
  renderOperandRow?: (args: {
    index: number;
    memberReference?: string;
    label: string;
    operand: string;
    rowTop: number;
    rowHeight: number;
    baselineY: number;
    labelX: number;
    valueX: number;
    fillColor: string;
  }) => ReactNode;
}

/**
 * React SVG component for boxed instructions (timers, counters, math, compare)
 * 
 * @param mnemonic - Instruction mnemonic (e.g., 'TON', 'ADD', 'EQU')
 * @param operands - Array of operand values
 * @param energized - Whether the instruction is energized (active)
 * @param borderColor - Override border/stroke color (default: currentColor)
 * @param bgColor - Override background fill color (default: none)
 * @param textColor - Override text color (default: inherits from borderColor)
 * @param energizedColor - Override energized state stroke color (default: DEFAULT_THEME.energizedColor)
 */
export function BoxSymbol({ 
  mnemonic, 
  operands = [], 
  energized = false,
  borderColor = 'currentColor',
  bgColor,
  textColor,
  energizedColor = DEFAULT_THEME.energizedColor,
  operandRowHeights,
  minimumWidth,
  instructionContext,
  binding: suppliedBinding,
  renderOperandRow,
}: BoxSymbolProps) {
  const binding = getInstructionBinding({ mnemonic, operands, binding: suppliedBinding }, instructionContext);
  const presentation = binding.presentation;
  const rows = getBoxRows(presentation, operandRowHeights);
  const measured = calculateBoundBoxDimensions(mnemonic, presentation, operandRowHeights);
  const dims = { ...measured, width: Math.max(measured.width, minimumWidth ?? 0) };

  const boxWidth = dims.width - CONNECTOR_LENGTH * 2;
  const boxHeight = dims.height;
  const centerY = dims.centerY;
  const separatorY = LINE_HEIGHT * 2 + 4;

  const strokeColor = energized ? energizedColor : borderColor;
  const fillColor = textColor || strokeColor;

  return (
    <g className={`box-instruction box-${mnemonic.toLowerCase()} ${energized ? 'energized' : ''}`}>
      {/* Left connector */}
      <line
        x1="0"
        y1={centerY}
        x2={CONNECTOR_LENGTH}
        y2={centerY}
        stroke={strokeColor}
        strokeWidth="1"
      />

      {/* Box outline */}
      <rect
        x={CONNECTOR_LENGTH}
        y="0"
        width={boxWidth}
        height={boxHeight}
        fill={bgColor || 'none'}
        stroke={strokeColor}
        strokeWidth="1"
      />

      {/* Instruction name */}
      <text
        x={CONNECTOR_LENGTH + boxWidth / 2}
        y={LINE_HEIGHT}
        textAnchor="middle"
        fontSize="11"
        fill={fillColor}
      >
        {presentation.displayName}
      </text>

      {/* Mnemonic */}
      <text
        x={CONNECTOR_LENGTH + boxWidth / 2}
        y={LINE_HEIGHT * 2}
        textAnchor="middle"
        fontSize="12"
        fontWeight="bold"
        fill={fillColor}
      >
        {mnemonic}
      </text>

      {/* Separator line */}
      <line
        x1={CONNECTOR_LENGTH + 2}
        y1={separatorY}
        x2={CONNECTOR_LENGTH + boxWidth - 2}
        y2={separatorY}
        stroke={strokeColor}
        strokeWidth="1"
      />

      <InstructionDiagnosticMarker
        diagnostics={binding.diagnostics}
        x={CONNECTOR_LENGTH + boxWidth - 7}
        y={8}
        color={fillColor}
      />

      {/* Source argument rows are shared with the pure layout measurement. */}
      {rows.map(({ sourceIndex, label, value, memberReference, rowHeight, rowTop, baselineY, memberBaselineY }) => (
        <g key={sourceIndex} data-rll-source-index={sourceIndex}>
          {renderOperandRow ? renderOperandRow({
            index: sourceIndex,
            label,
            operand: value,
            memberReference,
            rowTop,
            rowHeight,
            baselineY,
            labelX: CONNECTOR_LENGTH + 8,
            valueX: CONNECTOR_LENGTH + boxWidth - 8,
            fillColor,
          }) : (
            <>
              <text x={CONNECTOR_LENGTH + 8} y={baselineY} fontSize="11" fill={fillColor}>
                {label}
              </text>
              <text x={CONNECTOR_LENGTH + boxWidth - 8} y={baselineY} textAnchor="end" fontSize="11" fill={fillColor}>
                {value}
              </text>
            </>
          )}
          {memberReference && (
            <text
              x={CONNECTOR_LENGTH + boxWidth - 8}
              y={memberBaselineY}
              textAnchor="end"
              fontSize="10"
              opacity="0.7"
              fill={fillColor}
              data-rll-member-reference="true"
            >
              {memberReference}
            </text>
          )}
        </g>
      ))}

      {/* Right connector */}
      <line
        x1={CONNECTOR_LENGTH + boxWidth}
        y1={centerY}
        x2={dims.width}
        y2={centerY}
        stroke={strokeColor}
        strokeWidth="1"
      />
    </g>
  );
}

export default BoxSymbol;
