import { describe, expect, it } from 'vitest';
import { indexExplodedPreview, loadExplodedPreviewRoutine } from '../../src';
import { encode, preview, root } from './selected-declaration-fixtures';

const owner = `${root}/Programs/P/P.xml`;
const routinePath = `${root}/Programs/P/Routines/Logic.xml`;
const aoiPath = `${root}/AddOnInstructionDefinitions/A/A.xml`;
const parameters = '<Parameter Name="Command" DataType="BOOL" Usage="Input" Visible="true"/><Parameter Name="Running" DataType="BOOL" Usage="Output" Visible="true"/>';
const aoi = (attributes = ' Name="A"', locals = '') =>
  `<AddOnInstructionDefinition${attributes}><Parameters>${parameters}</Parameters><LocalTags>${locals}</LocalTags><Routines/></AddOnInstructionDefinition>`;
const brokenParameters = [
  '<Parameter DataType="BOOL" Usage="Input"/>',
  '<Parameter Name=" " DataType="BOOL" Usage="Input"/>',
  '<Parameter Name="command" DataType="BOOL" Usage="Input"/>',
] as const;

async function load(extra = '', instruction = 'XIC(Instance.Command);', version = 35, type = 'RLL', definitions?: Record<string, string>) {
  const body = type === 'RLL'
    ? `<RLLContent><Rung Type="N"><Text><![CDATA[${instruction}]]></Text></Rung></RLLContent>`
    : '<FBDContent SheetSize="A4" SheetOrientation="Landscape"><Sheet Number="1"><AddOnInstruction Name="A" ID="1" X="100" Y="100" Operand="Instance" VisiblePins="Command Running"/></Sheet></FBDContent>';
  const input = preview({
    [owner]: '<Program Name="P"><Tags/><Routines/></Program>',
    [aoiPath]: `<AddOnInstructionDefinition Name="A"><Parameters>${parameters}${extra}</Parameters><LocalTags/><Routines/></AddOnInstructionDefinition>`,
    [routinePath]: `<Routine Name="Logic" Type="${type}">${body}</Routine>`,
    [`${root}/Tags/Instance.xml`]: '<Tag Name="Instance" DataType="A"/>',
    [`${root}/Tags/Command.xml`]: '<Tag Name="Command" DataType="BOOL"/>',
    [`${root}/Tags/Running.xml`]: '<Tag Name="Running" DataType="BOOL"/>',
    ...definitions,
  }, `${version}.00`);
  // Header/owner metadata supplies the bounded context; the selected body is
  // read independently. The test does not request an unrelated value schema.
  input.source.readXmlMetadata = async path => encode(input.files[path]);
  const index = await indexExplodedPreview(input.source);
  const result = await loadExplodedPreviewRoutine(input.source, index, routinePath);
  return { ...input, index, result };
}

describe('selected RLL AOI evidence', () => {
  it.each(brokenParameters)('does not infer member types from an incomplete interface: %s', async extra => {
    const input = await load(extra);
    expect(input.result.routine?.rungs[0].raw).toBe('XIC(Instance.Command);');
    expect(input.result.references).toContainEqual(expect.objectContaining({ operand: 'Instance.Command', dataType: undefined }));
    expect(input.result.diagnostics).toContainEqual(expect.objectContaining({ code: 'UNRESOLVED_PREVIEW_REFERENCE', path: routinePath }));
    expect(input.files[routinePath]).toContain('XIC(Instance.Command);');
  });

  it.each(brokenParameters)('withholds an incomplete called AOI from instruction context: %s', async extra => {
    const { result } = await load(extra, 'A(Instance,Command,Running);');
    expect(result.routine?.rungs[0].raw).toBe('A(Instance,Command,Running);');
    expect(result.instructionContext?.rll?.aois).toEqual([]);
    expect(result.routine?.rungs[0].instructions[0].binding?.status).toBe('unavailable');
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'UNAVAILABLE_PREVIEW_AOI_CONTEXT', path: aoiPath }));
  });

  it.each([17, 33, 34, 35, 38])('retains complete AOI context and member typing in v%i', async version => {
    const member = await load('', 'XIC(Instance.Command);', version);
    expect(member.result.references).toContainEqual(expect.objectContaining({ operand: 'Instance.Command', dataType: 'BOOL' }));
    expect(member.result.diagnostics).toEqual([]);
    const called = await load('', 'A(Instance,Command,Running);', version);
    expect(called.result.instructionContext?.rll?.aois).toEqual([{ name: 'A', parameters: [
      { name: 'Command', dataType: 'BOOL', usage: 'Input', visible: true, required: undefined },
      { name: 'Running', dataType: 'BOOL', usage: 'Output', visible: true, required: undefined },
    ] }]);
  });

  it('keeps the existing incomplete-interface FBD fallback', async () => {
    const { result } = await load(brokenParameters[0], '', 35, 'FBD');
    expect(result.routine?.fbd?.sheets[0].elements[0].kind).toBe('placeholder');
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'UNAVAILABLE_PREVIEW_FBD_AOI_INTERFACE', path: aoiPath }));
  });

  it('keeps complete RLL context when an unrelated AOI local tag has no name', async () => {
    const definitions = { [aoiPath]: aoi(undefined, '<LocalTag DataType="DINT"/>') };
    const called = await load('', 'A(Instance,Command,Running);', 35, 'RLL', definitions);
    expect(called.result.instructionContext?.rll?.aois[0]?.parameters.map(parameter => parameter.name)).toEqual(['Command', 'Running']);
    const member = await load('', 'XIC(Instance.Command);', 35, 'RLL', definitions);
    expect(member.result.references).toContainEqual(expect.objectContaining({ operand: 'Instance.Command', dataType: 'BOOL' }));
    expect(member.result.diagnostics).toEqual([]);
  });

  it.each(['RLL', 'FBD'])('reports the candidate source for unresolved %s calls', async type => {
    const other = `${root}/AddOnInstructionDefinitions/B/B.xml`;
    for (const [definitions, paths] of [
      [{ [aoiPath]: aoi('') }, [aoiPath]],
      [{ [aoiPath]: aoi(' Name=""') }, [aoiPath]],
      [{ [aoiPath]: aoi(' Name="   "') }, [aoiPath]],
      [{ [aoiPath]: aoi(), [other]: aoi() }, [aoiPath, other]],
    ] as const) {
      const { result } = await load('', 'A(Instance,Command,Running);', 35, type, definitions);
      expect(result.diagnostics.filter(issue => issue.code === 'UNAVAILABLE_PREVIEW_AOI_CONTEXT').map(issue => issue.path)).toEqual(paths);
      if (type === 'RLL') {
        expect(result.instructionContext?.rll?.aois).toEqual([]);
        expect(result.routine?.rungs[0].instructions[0].binding?.status).toBe('unavailable');
      } else expect(result.routine?.fbd?.sheets[0].elements[0].kind).toBe('placeholder');
    }
  });

  it.each(['RLL', 'FBD'])('uses the declared %s AOI when a physical fallback has the same name', async type => {
    const other = `${root}/AddOnInstructionDefinitions/B/B.xml`;
    const { result } = await load('', 'A(Instance,Command,Running);', 35, type, { [aoiPath]: aoi(''), [other]: aoi() });
    expect(result.diagnostics).toEqual([]);
    if (type === 'RLL') expect(result.instructionContext?.rll?.aois.map(definition => definition.name)).toEqual(['A']);
    else expect(result.routine?.fbd?.sheets[0].elements[0].kind).toBe('add-on-instruction');
  });

  it('does not attribute a native RLL instruction to an anonymous AOI file', async () => {
    const { result } = await load('', 'XIC(Command);', 34, 'RLL', {
      [`${root}/AddOnInstructionDefinitions/XIC/XIC.xml`]: aoi(''),
    });
    expect(result.routine?.rungs[0].instructions[0].binding?.status).toBe('resolved');
    expect(result.diagnostics).toEqual([]);
  });
});
