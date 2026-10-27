import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { buildInlineDiffModel, classifyInstructionChange } from '../../src/diff';
import { parseRungDetailed } from '../../src/parsers/rung-parser';
import { InlineDiffRung } from '../../src/components/svg/diff/InlineDiffRung';
import type { RLLResolutionContext } from '../../src/rll';
import type { NormalizedRung } from '../../src/types';

const version = { softwareRevision: '34.01', processorType: '1756-L73' };
function rung(raw: string, context: RLLResolutionContext = version): NormalizedRung {
  return { number: 0, raw, ...parseRungDetailed(raw, context) };
}

describe('source edits that change RLL argument mapping', () => {
  it('preserves both count-delimited JSR mappings when the input count changes', () => {
    const older = rung('JSR(R,1,A,B);');
    const newer = rung('JSR(R,0,A,B);');
    const model = buildInlineDiffModel({ oldRung: older, newRung: newer });
    expect(model.nodes[0]).toMatchObject({ kind: 'instruction', state: 'replaced' });
    const markup = renderToStaticMarkup(<InlineDiffRung model={model} />);
    expect(markup).toContain('data-inline-diff-segment="old"');
    expect(markup).toContain('data-inline-diff-segment="new"');
    expect(markup).toContain('Input Par 1');
    expect(markup.match(/>Return Par 1<\/text>/g)).toHaveLength(2);
    expect(markup).toContain('Return Par 2');
  });

  it('preserves both AOI interfaces when source arguments and parameter labels change', () => {
    const context = (name: string): RLLResolutionContext => ({
      aois: [{ name: 'Shared', parameters: [{ name, usage: 'Input', dataType: 'DINT', required: true, visible: true }] }],
    });
    const older = rung('Shared(Instance,OldValue);', context('PreviousInput'));
    const newer = rung('Shared(Instance,NewValue);', context('CurrentInput'));
    const model = buildInlineDiffModel({ oldRung: older, newRung: newer });
    expect(model.nodes[0]).toMatchObject({ kind: 'instruction', state: 'replaced' });
    const markup = renderToStaticMarkup(<InlineDiffRung model={model} />);
    expect(markup).toContain('PreviousInput');
    expect(markup).toContain('CurrentInput');
    expect(markup).toContain('OldValue');
    expect(markup).toContain('NewValue');

    const unchangedSource = rung('Shared(Instance,OldValue);', context('CurrentInput'));
    expect(classifyInstructionChange(older.instructions[0], unchangedSource.instructions[0]).state).toBe('unchanged');
  });

  it('keeps ordinary argument text edits compact when their binding mapping stays the same', () => {
    const older = rung('JSR(R,1,OldInput,ReturnValue);');
    const newer = rung('JSR(R,1,NewInput,ReturnValue);');
    expect(classifyInstructionChange(older.instructions[0], newer.instructions[0]).state).toBe('text-modified');
  });
});
