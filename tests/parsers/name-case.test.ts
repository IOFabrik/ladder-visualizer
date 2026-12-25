import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseController } from '../parse-controller';

const parse = (declarations: string, programTags: string, rungs: string[]) => parseController(
  `<RSLogix5000Content SchemaRevision="1.0" SoftwareRevision="34.01" TargetName="C" TargetType="Controller" ContainsContext="false">
    <Controller Use="Target" Name="C" ProcessorType="1756-L73">${declarations}
      <Programs><Program Name="Main"><Tags>${programTags}</Tags><Routines><Routine Name="Logic" Type="RLL"><RLLContent>
        ${rungs.map((text, number) => `<Rung Number="${number}" Type="N"><Text><![CDATA[${text}]]></Text></Rung>`).join('')}
      </RLLContent></Routine></Routines></Program></Programs></Controller></RSLogix5000Content>`).data!;
const dataType = (name: string) => `<DataType Name="${name}" Family="NoFamily" Class="User"><Members>
  <Member Name="Level" DataType="STRING" Dimension="0" Hidden="false" ExternalAccess="Read/Write"/></Members></DataType>`;
const aoi = (name: string) => `<AddOnInstructionDefinition Name="${name}" Revision="1.0"><Parameters>
  <Parameter Name="Speed" TagType="Base" DataType="DINT" Usage="Input" Required="true" Visible="true"/></Parameters><Routines/></AddOnInstructionDefinition>`;
const tag = (name: string, type: string) => `<Tag Name="${name}" TagType="Base" DataType="${type}"/>`;
const bindings = (controller: ReturnType<typeof parse>) =>
  controller.programs[0].routines[0].rungs.map(rung => rung.instructions[0].binding!);

describe('names in another letter case', () => {
  const types = `<DataTypes>${dataType('Tank')}</DataTypes>`;

  it('gives a rung the types of its tags and members and the Add-On Instruction that it calls', () => {
    const controller = parse(
      `${types}<Tags>${tag('Tank1', 'TANK')}<Tag Name="Alias" TagType="Alias" AliasFor="TANK1"/></Tags>
        <AddOnInstructionDefinitions>${aoi('Pump')}</AddOnInstructionDefinitions>`,
      tag('Pump1', 'PUMP') + tag('Delay', 'timer'),
      ['MOV(TANK1.level,Text);', 'MOV(alias.LEVEL,Text);', 'pump(PUMP1,Speed);', 'TON(DELAY,?,?);']);
    const [direct, alias, call, timer] = bindings(controller);
    expect(direct.operands[0].types).toEqual(['String type']);
    expect(alias.operands[0].types).toEqual(['String type']);
    expect(call).toMatchObject({ diagnostics: [], operands: [{ label: 'Instance', types: ['Pump'] }, { label: 'Speed', types: ['DINT'] }] });
    expect(timer.diagnostics).toEqual([]);
    const names = controller.dataTypeCatalog!.map(type => type.name);
    expect(names.filter(name => /^(?:tank|pump|timer)$/i.test(name)).sort()).toEqual(['Pump', 'TIMER', 'Tank']);
  });

  it('prefers the tag of the program and keeps names that differ only in letter case ambiguous', () => {
    const source = (declarations: string, programTags: string, rung = 'MOV(VALUE,Text);') => bindings(parse(declarations, programTags, [rung]))[0];
    const controllerTag = `<Tags>${tag('Value', 'STRING')}</Tags>`;
    expect(source(controllerTag, '').operands[0].types).toEqual(['String type']);
    expect(source(controllerTag, tag('value', 'DINT')).operands[0].types).toContain('DINT');
    expect(source(controllerTag, tag('value', 'DINT') + tag('Value', 'DINT')).operands[0].types).toBeUndefined();
    expect(source(`<DataTypes>${dataType('Tank')}${dataType('TANK')}</DataTypes>`, tag('Tank1', 'Tank'), 'MOV(Tank1.Level,Text);').operands[0].types)
      .toBeUndefined();
    expect(source(`<AddOnInstructionDefinitions>${aoi('Pump')}${aoi('PUMP')}</AddOnInstructionDefinitions>`, tag('Pump1', 'Pump'), 'Pump(Pump1,Speed);').diagnostics)
      .toMatchObject([{ code: 'RLL_AMBIGUOUS_SIGNATURE' }]);
  });

  it('gives a function block the schema of its tag and the Add-On Instruction that it calls', () => {
    const native = readFileSync(new URL('../fixtures/exploded-preview/fbd-context/oracles/aoi-context.L5X', import.meta.url), 'utf8');
    const written = native.replace(/(<Block\b[^>]*Operand=")SharedBlock"/g, '$1SHAREDBLOCK"').replace(/(<AddOnInstruction\b[^>]*Name=")ValveAOI"/g, '$1valveaoi"');
    expect(written).not.toBe(native);
    const elements = (xml: string) => parseController(xml).data!.programs.flatMap(program => program.routines[0].fbd!.sheets[0].elements)
      .map(element => ({ kind: element.kind, ports: 'ports' in element ? element.ports : undefined }));
    expect(elements(written)).toEqual(elements(native));
    const twice = written.replace(/<AddOnInstructionDefinition\b[\s\S]*<\/AddOnInstructionDefinition>/, definition => definition + definition.replace('"ValveAOI"', '"VALVEAOI"'));
    expect(parseController(twice).data!.programs.flatMap(program => program.routines[0].fbd!.diagnostics)).toContainEqual(expect.objectContaining({ code: 'FBD_UNKNOWN_AOI' }));
  });
});
