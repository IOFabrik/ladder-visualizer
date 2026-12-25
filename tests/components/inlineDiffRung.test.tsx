import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { InlineDiffRung } from '../../src/components';
import { buildInlineDiffModel } from '../../src/diff';
import { buildRungModel, layoutRung } from '../../src/layout';
import type { LadderDiagramTheme, NormalizedRung } from '../../src/types';
import { createInstructionRegistry, registerAOI } from '../../src/types';
import { boundRung } from '../bound-rung';
import { verifiedRLLContext } from '../fixtures/rllContext';
import { parseController } from '../parse-controller';

const rung = (raw: string, comment?: string): NormalizedRung => ({ ...boundRung(raw, verifiedRLLContext, 31), comment });
const draw = (before: NormalizedRung | undefined, after: NormalizedRung | undefined, theme?: LadderDiagramTheme) =>
  renderToStaticMarkup(<InlineDiffRung model={buildInlineDiffModel({ oldRung: before, newRung: after })} theme={theme} />);
/** Drawn instructions in reading order, with the state that colors them. */
const drawn = (markup: string) => [...markup.matchAll(/data-mnemonic="(\w+)" data-state="([\w-]+)"/g)].map(match => `${match[1]} ${match[2]}`);
const count = (markup: string, text: string) => markup.split(text).length - 1;
/** Text of the old and the new version of one changed label, operand or comment. */
const changedText = (markup: string) => [...markup.matchAll(/data-inline-diff-text-row="(old|new)"[^>]*>(.*?)<\/text>/g)]
  .map(match => [match[1], match[2].replace(/<[^>]*>/g, '')]);

describe('InlineDiffRung', () => {
  it('renders AOI labels from an explicit controller context', () => {
    const instructionRegistry = createInstructionRegistry();
    registerAOI(instructionRegistry, {
      name: 'ContextAOI',
      parameters: [{ name: 'Context-Specific Input', usage: 'Input', required: true, visible: true }],
    });
    const instruction = { mnemonic: 'ContextAOI', category: 'aoi' as const, operands: ['AOI_Instance', 'InputTag'] };
    const model = buildRungModel({ number: 29, raw: '', elements: [instruction], instructions: [instruction] });
    expect(renderToStaticMarkup(<InlineDiffRung model={model} instructionContext={{ instructionRegistry }} />))
      .toContain('Context-Specific Input');
  });

  it.each([['added', '#0a0'], ['removed', '#a00']] as const)('washes a whole %s rung in its own color', (state, color) => {
    const theme = { diffRungAddedWash: '#0a0', diffRungRemovedWash: '#a00' };
    const source = rung('XIC(Start)OTE(Run);');
    const wash = (markup: string) => markup.match(/<rect[^>]*rung-wash[^>]*>/)?.[0];
    const comparison = state === 'added' ? draw(undefined, source, theme) : draw(source, undefined, theme);
    expect(wash(comparison)).toContain(color);
    expect(drawn(comparison)).toEqual([`XIC ${state}`, `OTE ${state}`]);
    const single = renderToStaticMarkup(<InlineDiffRung model={buildRungModel(source, state)} theme={theme} />);
    expect(single).toContain(`data-inline-diff-rung="31" data-state="${state}"`);
    expect(wash(single)).toContain(color);
    expect(drawn(single)).toEqual(['XIC unchanged', 'OTE unchanged']);
  });

  it('is as high as its layout at the width it gets', () => {
    const model = buildRungModel(rung('XIC(Start)OTE(Run);', 'Check the guard before the drive starts. '.repeat(12)), 'added');
    for (const width of [400, 1200]) {
      const markup = renderToStaticMarkup(<InlineDiffRung model={model} width={width} />);
      expect(markup).toContain(`<svg width="${width}" height="${layoutRung(model, width - 30).height}"`);
    }
  });

  it('retains both parsed AOI bindings in replacement segments despite a conflicting fallback context', () => {
    const source = (parameter: string, usage: 'Input' | 'Output', operand: string) => `
      <RSLogix5000Content TargetName="Fixture" TargetType="Controller" SoftwareRevision="34.01">
        <Controller Name="Fixture" ProcessorType="1756-L73">
          <AddOnInstructionDefinitions><AddOnInstructionDefinition Name="ContextAOI">
            <Parameters><Parameter Name="${parameter}" TagType="Base" DataType="DINT" Usage="${usage}" Required="true" Visible="true" /></Parameters>
            <LocalTags/><Routines><Routine Name="Logic" Type="RLL"><RLLContent/></Routine></Routines>
          </AddOnInstructionDefinition></AddOnInstructionDefinitions>
          <Programs><Program Name="MainProgram"><Tags>
            <Tag Name="Instance" TagType="Base" DataType="ContextAOI"/>
            <Tag Name="OldOperand" TagType="Base" DataType="DINT"/>
            <Tag Name="NewOperand" TagType="Base" DataType="DINT"/>
          </Tags><Routines><Routine Name="Main" Type="RLL"><RLLContent>
            <Rung Number="1" Type="N"><Text><![CDATA[ContextAOI(Instance,${operand});]]></Text></Rung>
          </RLLContent></Routine></Routines></Program></Programs>
        </Controller>
      </RSLogix5000Content>`;
    const previous = parseController(source('OldInput', 'Input', 'OldOperand'));
    expect(previous.success).toBe(true);
    const oldRung = previous.data!.programs[0].routines[0].rungs[0];
    const oldInstruction = oldRung.instructions[0];
    const oldBinding = oldInstruction.binding;
    const current = parseController(source('NewOutput', 'Output', 'NewOperand'));
    expect(current.success).toBe(true);
    const newRung = current.data!.programs[0].routines[0].rungs[0];
    const newInstruction = newRung.instructions[0];
    const newBinding = newInstruction.binding;
    expect(previous.context?.instructionRegistry).not.toBe(current.context?.instructionRegistry);
    expect(oldInstruction.mnemonic).toBe(newInstruction.mnemonic);
    expect(oldInstruction.operands).toEqual(['Instance', 'OldOperand']);
    expect(newInstruction.operands).toEqual(['Instance', 'NewOperand']);
    expect(oldBinding?.operands[1]).toMatchObject({ label: 'OldInput', role: 'input', raw: 'OldOperand' });
    expect(newBinding?.operands[1]).toMatchObject({ label: 'NewOutput', role: 'output', raw: 'NewOperand' });
    expect(oldBinding).not.toBe(newBinding);

    const model = buildInlineDiffModel({ oldRung, newRung });
    expect(model.nodes).toHaveLength(1);
    const node = model.nodes[0];
    expect(node).toMatchObject({ kind: 'instruction', state: 'replaced' });
    if (node.kind !== 'instruction') throw new Error('Expected an AOI replacement instruction');
    expect(node.oldInstruction).toBe(oldInstruction);
    expect(node.newInstruction).toBe(newInstruction);
    expect(node.oldInstruction?.binding).toBe(oldBinding);
    expect(node.newInstruction?.binding).toBe(newBinding);
    expect(model.hasStructuralChanges).toBe(true);
    expect(model.hasTextOnlyChanges).toBe(false);

    const wrongRegistry = createInstructionRegistry();
    registerAOI(wrongRegistry, { name: 'ContextAOI', parameters: [
      { name: 'WrongFallback', usage: 'InOut', required: true, visible: true },
    ] });
    const markup = renderToStaticMarkup(<InlineDiffRung model={model} instructionContext={{ instructionRegistry: wrongRegistry }} />);
    const oldIndex = markup.indexOf('data-mnemonic="ContextAOI" data-state="removed"');
    const newIndex = markup.indexOf('data-mnemonic="ContextAOI" data-state="added"');
    expect(oldIndex).toBeGreaterThanOrEqual(0);
    expect(newIndex).toBeGreaterThan(oldIndex);
    const oldSegment = markup.slice(oldIndex, newIndex);
    const newSegment = markup.slice(newIndex);
    expect(oldSegment).toContain('OldInput');
    expect(oldSegment).toContain('OldOperand');
    expect(oldSegment).not.toContain('NewOutput');
    expect(oldSegment).not.toContain('NewOperand');
    expect(newSegment).toContain('NewOutput');
    expect(newSegment).toContain('NewOperand');
    expect(newSegment).not.toContain('OldInput');
    expect(newSegment).not.toContain('OldOperand');
    expect(markup).not.toContain('WrongFallback');
    expect(oldInstruction.binding).toBe(oldBinding);
    expect(newInstruction.binding).toBe(newBinding);
  });

  it('draws a replaced instruction before its replacement', () => {
    expect(drawn(draw(rung('XIC(Start)OTE(Run);'), rung('XIO(Start)OTE(Run);'))))
      .toEqual(['XIC removed', 'XIO added', 'OTE unchanged']);
  });

  it('tints only an added or a removed instruction', () => {
    const short = rung('XIC(Start)OTE(Run);'), long = rung('XIC(Start)XIC(Override)OTE(Run);');
    const theme = { diffAddedFillColor: '#0a0', diffRemovedFillColor: '#a00' };
    const added = draw(short, long, theme), removed = draw(long, short, theme);
    expect(drawn(added)).toEqual(['XIC unchanged', 'XIC added', 'OTE unchanged']);
    expect(drawn(removed)).toEqual(['XIC unchanged', 'XIC removed', 'OTE unchanged']);
    expect([count(added, 'fill="#0a0" class="change-tint"'), count(removed, 'fill="#a00" class="change-tint"')]).toEqual([1, 1]);
  });

  it('tints an added branch leg and keeps connectors and leg wires in their own colors', () => {
    const theme = { branchConnectorColor: '#913f7a', wireColor: '#147a91', diffAddedFillColor: '#d7f5dd', diffAddedBorderColor: '#0f9d58' };
    const markup = draw(rung('[XIC(A),[XIC(B),XIC(C)]]OTE(Run);'), rung('[XIC(A),[XIC(B),XIC(C)],OTE(Alarm)]OTE(Run);'), theme);
    expect(markup).toContain('class="branch-leg" data-state="added"');
    expect(count(markup, 'fill="#d7f5dd" class="change-tint"')).toBe(2);
    expect(count(markup, 'stroke="#913f7a" class="branch-connector"')).toBe(4);
    expect(count(markup, 'class="branch-connector"')).toBe(4);
    expect(count(markup, 'stroke="#147a91" class="wire"')).toBeGreaterThan(5);
    expect(markup).not.toMatch(/NaN|change-tint"[^>]*stroke=/);
  });

  it('draws unchanged boxes in the box colors and added boxes in the change color', () => {
    const theme = { boxBorderColor: '#112233', boxTextColor: '#abcdef', boxBgColor: '#f5f5dc', diffAddedBorderColor: '#0f9d58' };
    const source = rung('EQU(One,Two);');
    const plain = draw(source, source, theme), added = draw(undefined, source, theme);
    expect(plain).toMatch(/<rect[^>]*fill="#f5f5dc" stroke="#112233"/);
    expect(plain).toContain('fill="#abcdef"');
    expect(added).toMatch(/<rect[^>]*fill="transparent" stroke="#0f9d58"/);
    expect(added).not.toContain('#112233');
  });

  it.each(['XIC(Local:1:I.Data.0)OTE(Run);', '[OTE(Local:1:I.Data.0),OTE(Run)];'])('shows both labels of a changed contact or coil in %s', before => {
    const markup = draw(rung(before), rung(before.replace(':1:I.Data.0', ':2:I.Data.1')));
    expect(markup).toContain('data-inline-diff-native-text="label"');
    expect(changedText(markup)).toEqual([['old', 'Local:1:I.Data.0'], ['new', 'Local:2:I.Data.1']]);
    expect(count(markup, 'text-decoration="line-through"')).toBe(1);
    expect(drawn(markup).filter(entry => /added|removed/.test(entry))).toEqual([]);
  });

  it('shows both values of every changed box operand in its own row', () => {
    const markup = draw(rung('MUL(MotorSpeedSource,ScaleFactorA,Dest);'), rung('MUL(MotorSpeedFallback,ScaleFactorB,Dest);'));
    expect(drawn(markup)).toEqual(['MUL text-modified']);
    for (const index of [0, 1]) expect(markup).toContain(`data-inline-diff-native-text="operand" data-inline-diff-operand-index="${index}"`);
    expect(markup).not.toContain('data-inline-diff-operand-index="2"');
    expect(changedText(markup)).toEqual([
      ['old', 'MotorSpeedSource'], ['new', 'MotorSpeedFallback'], ['old', 'ScaleFactorA'], ['new', 'ScaleFactorB'],
    ]);
  });

  it('draws an unchanged comment once and a changed comment as old and new text', () => {
    const same = draw(rung('XIC(A);', 'Cooker #1'), rung('XIC(A);', 'Cooker #1'));
    expect(same).toMatch(/data-rung-comment="true"><text[^>]*><tspan[^>]*>Cooker #1</);
    expect(changedText(same)).toEqual([]);
    const changed = draw(rung('XIC(A);', 'Old note'), rung('XIC(A);', 'New note'));
    expect(changed).toContain('data-rung-comment="true" data-inline-diff-native-text="comment"');
    expect(changedText(changed)).toEqual([['old', 'Old note'], ['new', 'New note']]);
  });
});
