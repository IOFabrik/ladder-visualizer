import { memo } from 'react';
import {
  BRANCH_CONNECTOR_WIDTH, COMMENT_LINE_HEIGHT, RAIL_WIDTH, SYMBOL_HEIGHT, SYMBOL_WIDTH, rowStarts,
  type BranchLayout, type InstructionLayout, type PartLayout, type RowLayout, type RungCommentBlock, type RungLayout,
} from '../../layout/rungLayout';
import type { LadderDiagramTheme } from '../../types';
import { BoxSymbol } from './BoxSymbol';
import { CoilSymbol } from './CoilSymbol';
import { ContactSymbol } from './ContactSymbol';
import { InstructionDiagnosticMarker } from './InstructionDiagnosticMarker';

type Theme = Required<LadderDiagramTheme>;

/** The tint and line color of something that exists in only one version. */
function changeColors(state: string, theme: Theme): { tint: string; line: string } | undefined {
  if (state === 'added') return { tint: theme.diffAddedFillColor, line: theme.diffAddedBorderColor };
  if (state === 'removed') return { tint: theme.diffRemovedFillColor, line: theme.diffRemovedBorderColor };
}

function Wire({ from, to, color }: { from: number; to: number; color: string }) {
  return to > from ? <line x1={from} y1="0" x2={to} y2="0" stroke={color} className="wire" /> : null;
}

/** Everything below is drawn around a wire at y = 0. */
function Tint({ width, above, below, color }: { width: number; above: number; below: number; color?: string }) {
  return color
    ? <rect y={-above} width={width} height={above + below} rx={4} fill={color} className="change-tint" /> : null;
}

function Label({ layout, x, color, theme }: { layout: InstructionLayout; x: number; color: string; theme: Theme }) {
  const change = layout.changes.find(({ operandIndex }) => operandIndex === 0)?.change;
  const symbolTop = -SYMBOL_HEIGHT / 2;
  if (!change) {
    return <text x={x} y={symbolTop - 5} textAnchor="middle" fontSize="10" fontWeight="500" fill={color}
      className="instruction-label">{layout.binding.presentation.rows[0]?.value}</text>;
  }
  return (
    <g textAnchor="middle" data-inline-diff-native-text="label">
      <text x={x} y={symbolTop - 18} fontSize="9" fill={theme.diffOldTextColor} textDecoration="line-through"
        data-inline-diff-text-row="old">{change.oldText}</text>
      <text x={x} y={symbolTop - 7} fontSize="10" fontWeight="700" fill={theme.diffNewTextColor}
        data-inline-diff-text-row="new">{change.newText}</text>
    </g>
  );
}

function InstructionDrawing({ layout, theme }: { layout: InstructionLayout; theme: Theme }) {
  const { instruction: { mnemonic }, binding, box, width } = layout;
  const change = changeColors(layout.state, theme);
  const Symbol = binding.presentation.symbolType === 'contact' ? ContactSymbol : CoilSymbol;
  const symbolStart = (width - SYMBOL_WIDTH) / 2, wire = change?.line ?? theme.wireColor;
  // A symbol is complete without the operand details that a version may lack.
  const warnings = binding.diagnostics.filter(({ severity }) => severity === 'warning');
  return (
    <g className="instruction" data-mnemonic={mnemonic} data-state={layout.state}
      transform={`translate(${layout.x} 0)`}>
      <Tint {...layout} color={change?.tint} />
      {box ? (
        <g transform={`translate(0 ${-box.height / 2})`}>
          <BoxSymbol mnemonic={mnemonic} binding={binding} box={box}
            borderColor={change?.line ?? theme.boxBorderColor}
            bgColor={change ? 'transparent' : theme.boxBgColor}
            textColor={change?.line ?? theme.boxTextColor}
            oldTextColor={theme.diffOldTextColor} newTextColor={theme.diffNewTextColor} />
        </g>
      ) : (
        <>
          <Label layout={layout} x={width / 2} color={change?.line ?? theme.labelColor} theme={theme} />
          <Wire from={0} to={symbolStart} color={wire} />
          <Wire from={symbolStart + SYMBOL_WIDTH} to={width} color={wire} />
          <InstructionDiagnosticMarker diagnostics={warnings} x={width - 3} y={-SYMBOL_HEIGHT / 2 - 8}
            color={change?.line ?? theme.labelColor} />
          <g transform={`translate(${symbolStart} ${-SYMBOL_HEIGHT / 2})`}>
            <Symbol mnemonic={mnemonic} color={change?.line
              ?? (binding.presentation.symbolType === 'contact' ? theme.contactColor : theme.coilColor)} />
          </g>
        </>
      )}
    </g>
  );
}

function BranchDrawing({ layout, theme }: { layout: BranchLayout; theme: Theme }) {
  const { legs, width } = layout, bottom = legs[legs.length - 1]?.wire;
  return (
    <g className="branch-group" data-state={layout.state} transform={`translate(${layout.x} 0)`}>
      {legs.length > 1 && [0, width].map(x => (
        <line key={x} x1={x} y1="0" x2={x} y2={bottom} stroke={theme.branchConnectorColor} className="branch-connector" />
      ))}
      {legs.map((leg, index) => (
        <g key={index} className="branch-leg" data-state={leg.state} transform={`translate(0 ${leg.wire})`}>
          <Tint width={width} above={leg.above} below={leg.below} color={changeColors(leg.state, theme)?.tint} />
          <Wire from={0} to={BRANCH_CONNECTOR_WIDTH} color={theme.wireColor} />
          <Row row={leg} x={BRANCH_CONNECTOR_WIDTH} theme={theme} />
          <Wire from={BRANCH_CONNECTOR_WIDTH + leg.width} to={width} color={theme.wireColor} />
        </g>
      ))}
    </g>
  );
}

const Part = ({ part, theme }: { part: PartLayout; theme: Theme }) => part.kind === 'branch'
  ? <BranchDrawing layout={part} theme={theme} /> : <InstructionDrawing layout={part} theme={theme} />;

const Row = ({ row, x, theme }: { row: RowLayout; x: number; theme: Theme }) => (
  <g transform={`translate(${x} 0)`}>{row.parts.map((part, index) => <Part key={index} part={part} theme={theme} />)}</g>
);

const COMMENT_STYLE = {
  unchanged: { fontSize: 11 },
  removed: { fontSize: 10, textDecoration: 'line-through', 'data-inline-diff-text-row': 'old' },
  added: { fontSize: 11, fontWeight: 700, 'data-inline-diff-text-row': 'new' },
};

function Comment({ blocks, x, theme }: { blocks: RungCommentBlock[]; x: number; theme: Theme }) {
  const color = { unchanged: theme.labelColor, removed: theme.diffOldTextColor, added: theme.diffNewTextColor };
  return (
    <g textAnchor="middle" data-rung-comment="true"
      data-inline-diff-native-text={blocks.some(({ state }) => state !== 'unchanged') ? 'comment' : undefined}>
      {blocks.map(({ state, top, lines }) => (
        <text key={state} fill={color[state]} xmlSpace="preserve" {...COMMENT_STYLE[state]}>
          {lines.map((line, index) => (
            <tspan key={index} x={x} y={top + 11 + index * COMMENT_LINE_HEIGHT}>{line || ' '}</tspan>
          ))}
        </text>
      ))}
    </g>
  );
}

/** One rung between its power rails, without the rung number. The origin is the top of the left rail. */
export const RungDrawing = memo(function RungDrawing({ layout, theme }: { layout: RungLayout; theme: Theme }) {
  const { width, height, wire, conditions, operations, model: { rungState } } = layout;
  const start = rowStarts(layout);
  const wash = rungState === 'added' ? theme.diffRungAddedWash : rungState === 'removed' ? theme.diffRungRemovedWash : undefined;
  return (
    <>
      {wash && <rect width={width} height={height} fill={wash} className="rung-wash" />}
      {[0, width - RAIL_WIDTH].map(x => (
        <rect key={x} x={x} width={RAIL_WIDTH} height={height} fill={theme.powerRailColor} className="power-rail" />
      ))}
      {layout.comment.length > 0 && <Comment blocks={layout.comment} x={width / 2} theme={theme} />}
      <g className="rung-line" transform={`translate(0 ${wire})`}>
        <Wire from={RAIL_WIDTH} to={start.conditions} color={theme.wireColor} />
        <Row row={conditions} x={start.conditions} theme={theme} />
        <Wire from={start.conditions + conditions.width} to={start.operations} color={theme.wireColor} />
        <Row row={operations} x={start.operations} theme={theme} />
        <Wire from={start.operations + operations.width} to={width - RAIL_WIDTH} color={theme.wireColor} />
      </g>
    </>
  );
});
