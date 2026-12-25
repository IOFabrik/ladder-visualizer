import type { RLLInstructionBinding } from '../../rll';
import { BOX_CONNECTOR_LENGTH, BOX_LINE_HEIGHT, type BoxLayout } from '../../layout/boxLayout';
import { InstructionDiagnosticMarker } from './InstructionDiagnosticMarker';

export interface BoxSymbolProps {
  mnemonic: string;
  binding: RLLInstructionBinding;
  box: BoxLayout;
  borderColor: string;
  bgColor: string;
  textColor: string;
  oldTextColor: string;
  newTextColor: string;
}

/** Boxed instruction, such as a timer or a comparison. The wire enters at half height. */
export function BoxSymbol({
  mnemonic, binding, box, borderColor, bgColor, textColor, oldTextColor, newTextColor,
}: BoxSymbolProps) {
  const left = BOX_CONNECTOR_LENGTH, right = box.width - BOX_CONNECTOR_LENGTH;
  const center = box.width / 2, middle = box.height / 2, separator = BOX_LINE_HEIGHT * 2 + 4;
  const value = { x: right - 8, textAnchor: 'end' as const };
  return (
    <g className={`box-instruction box-${mnemonic.toLowerCase()}`} fontSize="11" fill={textColor}>
      <path d={`M0 ${middle}H${left}M${right} ${middle}H${box.width}`} stroke={borderColor} />
      <rect x={left} y="0" width={right - left} height={box.height} fill={bgColor} stroke={borderColor} />
      <text x={center} y={BOX_LINE_HEIGHT} textAnchor="middle">{binding.presentation.displayName}</text>
      <text x={center} y={BOX_LINE_HEIGHT * 2} textAnchor="middle" fontSize="12" fontWeight="bold">{mnemonic}</text>
      <path d={`M${left + 2} ${separator}H${right - 2}`} stroke={borderColor} />
      <InstructionDiagnosticMarker diagnostics={binding.diagnostics} x={right - 7} y={8} color={textColor} />
      {box.rows.map(row => (
        <g key={row.sourceIndex} data-rll-source-index={row.sourceIndex}>
          <text x={left + 8} y={row.top + 12}>{row.label}</text>
          {row.change ? (
            <g data-inline-diff-native-text="operand" data-inline-diff-operand-index={row.sourceIndex}>
              <text {...value} y={row.top + 11} fontSize="9" fill={oldTextColor} textDecoration="line-through"
                data-inline-diff-text-row="old">{row.change.oldText}</text>
              <text {...value} y={row.top + 24} fontSize="10" fontWeight="700" fill={newTextColor}
                data-inline-diff-text-row="new">{row.change.newText}</text>
            </g>
          ) : <text {...value} y={row.top + 12}>{row.value}</text>}
          {row.memberReference && (
            <text {...value} y={row.memberTop + 10} fontSize="10" opacity="0.7" data-rll-member-reference="true">
              {row.memberReference}
            </text>
          )}
        </g>
      ))}
    </g>
  );
}
