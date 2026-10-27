import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { BoxSymbol, calculateBoxDimensions } from '../../src/components/svg/BoxSymbol';
import { VirtualizedLadderDiagram } from '../../src/components/svg/VirtualizedLadderDiagram';
import { InlineDiffRung } from '../../src/components/svg/diff/InlineDiffRung';
import { buildInlineDiffModel } from '../../src/diff';
import { calculateInstructionDimensions, calculateBoundBoxDimensions, getBoxRows, getInstructionBinding } from '../../src/layout';
import { prepareInlineDiffRungRenderLayout } from '../../src/layout/diffLayoutAdapters';
import { resolveRLLInstruction } from '../../src/rll';
import type { Instruction, NormalizedRung } from '../../src/types';
import { createInstructionRegistry } from '../../src/types';
import { verifiedRLLContext, withVerifiedRLLBinding } from '../fixtures/rllContext';

function rung(instruction: Instruction): NormalizedRung {
  return { number: 0, raw: `${instruction.mnemonic}(${instruction.operands.join(',')});`, instructions: [instruction], elements: [instruction] };
}

function bound(mnemonic: string, operands: string[]): Instruction {
  return withVerifiedRLLBinding({ mnemonic, operands, category: 'other' });
}

function boxWidth(markup: string): number {
  const match = markup.match(/<rect x="10" y="0" width="([\d.]+)"/);
  expect(match).not.toBeNull();
  return Number(match?.[1]) + 20;
}

describe('RLL presentation across layout and rendering', () => {
  it('renders context-free and unsupported contacts as generic blocks despite legacy categories', () => {
    for (const binding of [undefined, resolveRLLInstruction({ mnemonic: 'XIC', operands: ['StartPB'] }, {
      softwareRevision: '35.00', processorType: '1756-L73',
    }), resolveRLLInstruction({ mnemonic: 'XIC', operands: ['StartPB'] }, {
      softwareRevision: '34.01', processorType: 'unrecognized-controller',
    })]) {
      const instruction: Instruction = { mnemonic: 'XIC', operands: ['StartPB'], category: 'input', binding };
      const ordinary = renderToStaticMarkup(<VirtualizedLadderDiagram rungs={[rung(instruction)]} />);
      const comparison = renderToStaticMarkup(<InlineDiffRung model={buildInlineDiffModel({ newRung: rung(instruction) })} />);
      for (const markup of [ordinary, comparison]) {
        expect(markup).toContain('box-xic');
        expect(markup).toContain('Param 1');
        expect(markup).toContain('StartPB');
        expect(markup).not.toContain('contact-xic');
        expect(markup).not.toContain('Examine If');
        expect(markup).toContain('data-rll-diagnostic="true"');
      }
      expect(boxWidth(ordinary)).toBe(boxWidth(comparison));
      expect(calculateInstructionDimensions(instruction)).toEqual(calculateBoxDimensions('XIC', ['StartPB']));
    }
  });

  it('uses the same verified rows and measured box width in ordinary and comparison SVG', () => {
    const instruction = bound('ADD', ['SourceOne', 'SourceTwo', 'Destination']);
    const binding = getInstructionBinding(instruction);
    const dimensions = calculateInstructionDimensions(instruction);
    const ordinary = renderToStaticMarkup(<VirtualizedLadderDiagram rungs={[rung(instruction)]} />);
    const comparison = renderToStaticMarkup(<InlineDiffRung model={buildInlineDiffModel({ oldRung: rung(instruction), newRung: rung(instruction) })} />);
    expect(binding.status).toBe('resolved');
    for (const row of binding.presentation.rows) {
      expect(ordinary).toContain(row.label);
      expect(comparison).toContain(row.label);
    }
    expect(boxWidth(ordinary)).toBe(dimensions.width);
    expect(boxWidth(comparison)).toBe(dimensions.width);
  });

  it('keeps timer placeholders separate from independently proven member references and measures both', () => {
    const instruction = bound('TON', ['TimerTag', '?', '?']);
    const binding = getInstructionBinding(instruction);
    const markup = renderToStaticMarkup(<BoxSymbol mnemonic="TON" operands={instruction.operands} binding={binding} />);
    const references = binding.presentation.rows.filter(({ memberReference }) => memberReference);
    expect(binding.status).toBe('resolved');
    expect(references).toHaveLength(2);
    expect(binding.presentation.rows.map(({ value }) => value)).toEqual(['TimerTag', '?', '?']);
    expect(markup.match(/>\?<\/text>/g)).toHaveLength(2);
    expect(markup).toContain('TimerTag.PRE');
    expect(markup).toContain('TimerTag.ACC');
    expect(getBoxRows(binding.presentation).filter(({ memberBaselineY }) => memberBaselineY !== undefined)).toHaveLength(2);
    expect(boxWidth(markup)).toBe(calculateBoundBoxDimensions('TON', binding.presentation).width);
  });

  it('keeps raw source indexes for count-delimited JSR operand highlights', () => {
    const before = bound('JSR', ['SubRoutine', '1', 'OldInput', 'ReturnTag']);
    const after = bound('JSR', ['SubRoutine', '1', 'LongUpdatedInputTag', 'ReturnTag']);
    const model = buildInlineDiffModel({ oldRung: rung(before), newRung: rung(after) });
    const prepared = prepareInlineDiffRungRenderLayout(model);
    const markup = renderToStaticMarkup(<InlineDiffRung model={model} />);
    expect(markup).toContain('data-inline-diff-operand-index="2"');
    expect(markup).toContain('LongUpdatedInputTag');
    expect(markup).toContain('OldInput');
    const node = [...prepared.layout.lines[0].conditions, ...prepared.layout.lines[0].operations][0];
    expect(node.kind).toBe('instruction');
    expect(boxWidth(markup)).toBe(node.dimensions.width);
    expect(markup).not.toContain('NaN');
  });

  it('does not hide an older, wider changed argument outside the measured comparison box', () => {
    const before = bound('ADD', ['AnExtremelyLongPreviousSourceArgument', 'B', 'Dest']);
    const after = bound('ADD', ['A', 'B', 'Dest']);
    const model = buildInlineDiffModel({ oldRung: rung(before), newRung: rung(after) });
    const prepared = prepareInlineDiffRungRenderLayout(model);
    const markup = renderToStaticMarkup(<InlineDiffRung model={model} />);
    const node = prepared.layout.lines[0].operations[0];
    expect(boxWidth(markup)).toBe(node.dimensions.width);
    expect(node.dimensions.width).toBeGreaterThan(calculateInstructionDimensions(after).width);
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

  it('adapts direct component callers through verified context without changing their props', () => {
    const instructionContext = { instructionRegistry: createInstructionRegistry(verifiedRLLContext), rll: verifiedRLLContext };
    const markup = renderToStaticMarkup(<BoxSymbol mnemonic="ADD" operands={['A', 'B', 'Dest']} instructionContext={instructionContext} />);
    expect(markup).not.toContain('Param 1');
    expect(boxWidth(markup)).toBe(calculateBoxDimensions('ADD', ['A', 'B', 'Dest'], undefined, instructionContext).width);
  });
});
