import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { VirtualizedLadderDiagram } from '../../src/components/svg/VirtualizedLadderDiagram';
import { InlineDiffRung } from '../../src/components/svg/InlineDiffRung';
import { buildInlineDiffModel } from '../../src/diff';
import { buildRungModel, layoutRung } from '../../src/layout';
import { resolveRLLInstruction } from '../../src/rll';
import { getInstructionBinding } from '../../src/rll/instructionPresentation';
import type { Instruction, NormalizedRung } from '../../src/types';
import { boundRung } from '../bound-rung';
import { verifiedRLLContext, withVerifiedRLLBinding } from '../fixtures/rllContext';

function rung(instruction: Instruction): NormalizedRung {
  return { number: 0, raw: `${instruction.mnemonic}(${instruction.operands.join(',')});`, instructions: [instruction], elements: [instruction] };
}

function bound(mnemonic: string, operands: string[]): Instruction {
  return withVerifiedRLLBinding({ mnemonic, operands, category: 'other' });
}

/** Width of the first instruction in the layout. */
function measuredWidth(model: Parameters<typeof layoutRung>[0]): number {
  const { conditions, operations } = layoutRung(model, 0);
  return [...conditions.parts, ...operations.parts][0].width;
}

function boxWidth(markup: string): number {
  const match = markup.match(/<rect x="10" y="0" width="([\d.]+)"/);
  expect(match).not.toBeNull();
  return Number(match?.[1]) + 20;
}

describe('RLL presentation across layout and rendering', () => {
  it('draws contacts and coils as symbols and other instructions as generic blocks when metadata is unavailable', () => {
    for (const context of [undefined, { softwareRevision: '35.00', processorType: '1756-L73' }, { softwareRevision: '34.01', processorType: 'unrecognized-controller' }]) {
      const source = boundRung('XIC(StartPB)EQU(Level,Limit)OTE(Run);', context);
      const ordinary = renderToStaticMarkup(<VirtualizedLadderDiagram rungs={[source]} />);
      const comparison = renderToStaticMarkup(<InlineDiffRung model={buildInlineDiffModel({ newRung: source })} />);
      for (const markup of [ordinary, comparison]) {
        expect(markup).toContain('contact-xic');
        expect(markup).toContain('coil-ote');
        expect(markup).toContain('box-equ');
        expect(markup).toContain('Param 1');
        expect(markup).not.toContain('Equal');
        // The block explains itself. The contact and the coil need no explanation.
        expect(markup.match(/data-rll-diagnostic="true"/g)).toHaveLength(1);
      }
      expect(boxWidth(ordinary)).toBe(boxWidth(comparison));
    }
  });

  it('binds, draws and compares the arguments after an empty argument in their own places', () => {
    const [before, after] = ['JSR(Sub,1,,Result);', 'JSR(Sub,1,Input,Result);'].map(text => boundRung(text, verifiedRLLContext));
    const rows = getInstructionBinding(before.instructions[0]).presentation.rows;
    expect(rows.map(row => row.value)).toEqual(['Sub', '1', '', 'Result']);
    expect(rows.map(row => row.label)).toEqual(getInstructionBinding(after.instructions[0]).presentation.rows.map(row => row.label));
    const markup = renderToStaticMarkup(<VirtualizedLadderDiagram rungs={[before]} />);
    expect(markup.match(/data-rll-source-index="\d"/g)).toHaveLength(4);
    const comparison = renderToStaticMarkup(<InlineDiffRung model={buildInlineDiffModel({ oldRung: before, newRung: after })} />);
    expect(comparison.match(/data-inline-diff-operand-index="\d"/g)).toEqual(['data-inline-diff-operand-index="2"']);
  });

  it('puts no question mark on a contact or coil whose operand a version leaves unresolved', () => {
    const source = boundRung('XIC(StartPB)OTE(Run);', { softwareRevision: '38.00', processorType: '1756-L85E' });
    expect(source.instructions[0].binding?.status).toBe('partial');
    expect(renderToStaticMarkup(<VirtualizedLadderDiagram rungs={[source]} />)).not.toContain('data-rll-diagnostic');
  });

  it('uses the same verified rows and measured box width in ordinary and comparison SVG', () => {
    const instruction = bound('ADD', ['SourceOne', 'SourceTwo', 'Destination']);
    const binding = getInstructionBinding(instruction);
    const width = measuredWidth(buildRungModel(rung(instruction)));
    const ordinary = renderToStaticMarkup(<VirtualizedLadderDiagram rungs={[rung(instruction)]} />);
    const comparison = renderToStaticMarkup(<InlineDiffRung model={buildInlineDiffModel({ oldRung: rung(instruction), newRung: rung(instruction) })} />);
    expect(binding.status).toBe('resolved');
    for (const row of binding.presentation.rows) {
      expect(ordinary).toContain(row.label);
      expect(comparison).toContain(row.label);
    }
    expect(boxWidth(ordinary)).toBe(width);
    expect(boxWidth(comparison)).toBe(width);
  });

  it('keeps timer placeholders separate from independently proven member references and measures both', () => {
    const instruction = bound('TON', ['TimerTag', '?', '?']);
    const binding = getInstructionBinding(instruction);
    const markup = renderToStaticMarkup(<InlineDiffRung model={buildRungModel(rung(instruction))} />);
    const references = binding.presentation.rows.filter(({ memberReference }) => memberReference);
    expect(binding.status).toBe('resolved');
    expect(references).toHaveLength(2);
    expect(binding.presentation.rows.map(({ value }) => value)).toEqual(['TimerTag', '?', '?']);
    expect(markup.match(/>\?<\/text>/g)).toHaveLength(2);
    expect(markup).toContain('TimerTag.PRE');
    expect(markup).toContain('TimerTag.ACC');
    expect(boxWidth(markup)).toBe(measuredWidth(buildRungModel(rung(instruction))));
  });

  it('keeps raw source indexes for count-delimited JSR operand highlights', () => {
    const before = bound('JSR', ['SubRoutine', '1', 'OldInput', 'ReturnTag']);
    const after = bound('JSR', ['SubRoutine', '1', 'LongUpdatedInputTag', 'ReturnTag']);
    const model = buildInlineDiffModel({ oldRung: rung(before), newRung: rung(after) });
    const markup = renderToStaticMarkup(<InlineDiffRung model={model} />);
    expect(markup).toContain('data-inline-diff-operand-index="2"');
    expect(markup).toContain('LongUpdatedInputTag');
    expect(markup).toContain('OldInput');
    expect(boxWidth(markup)).toBe(measuredWidth(model));
    expect(markup).not.toContain('NaN');
  });

  it('does not hide an older, wider changed argument outside the measured comparison box', () => {
    const before = bound('ADD', ['AnExtremelyLongPreviousSourceArgument', 'B', 'Dest']);
    const after = bound('ADD', ['A', 'B', 'Dest']);
    const model = buildInlineDiffModel({ oldRung: rung(before), newRung: rung(after) });
    const markup = renderToStaticMarkup(<InlineDiffRung model={model} />);
    expect(boxWidth(markup)).toBe(measuredWidth(model));
    expect(measuredWidth(model)).toBeGreaterThan(measuredWidth(buildRungModel(rung(after))));
  });

  it('renders unresolved v38 timer positions neutrally with the same local explanation in both views', () => {
    const source = { mnemonic: 'TON', operands: ['TimerTag', '?', '?'] };
    const binding = resolveRLLInstruction(source, {
      softwareRevision: '38.00', processorType: '1756-L85E', lookupOperandType: () => 'TIMER',
    });
    const instruction: Instruction = { ...source, category: 'timer', binding };
    const ordinary = renderToStaticMarkup(<VirtualizedLadderDiagram rungs={[rung(instruction)]} />);
    const comparison = renderToStaticMarkup(<InlineDiffRung model={buildInlineDiffModel({ newRung: rung(instruction) })} />);
    expect(binding.status).toBe('partial');
    expect(binding.presentation.rows.slice(1).map(({ label }) => label)).toEqual(['Param 2', 'Param 3']);
    for (const markup of [ordinary, comparison]) {
      expect(markup).toContain('Param 2');
      expect(markup).toContain('Param 3');
      expect(markup).toContain('data-rll-diagnostic="true"');
      expect(markup).not.toContain('TimerTag.PRE');
      expect(markup).not.toContain('TimerTag.ACC');
    }
    expect(boxWidth(ordinary)).toBe(boxWidth(comparison));
  });
});
