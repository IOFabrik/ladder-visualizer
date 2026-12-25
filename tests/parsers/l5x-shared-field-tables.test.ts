import { describe, expect, it } from 'vitest';
import { parseController } from '../parse-controller';

const parse = (body: string) => parseController(`<RSLogix5000Content SchemaRevision="1.0" SoftwareRevision="34.01" TargetName="C" TargetType="Controller" ContainsContext="false">
  <Controller Use="Target" Name="C">${body}</Controller></RSLogix5000Content>`);

describe('rules that every L5X entity shares', () => {
  it('warns about an unknown data node of every kind of owner', () => {
    const known = (element: string) => `<${element} Format="Decorated"><DataValue DataType="DINT" Radix="Decimal" Value="1"/></${element}>`;
    const unknown = (element: string) => `<${element} Format="Decorated"><Other/></${element}>`;
    const { warnings } = parse(`
      <AddOnInstructionDefinitions><AddOnInstructionDefinition Name="A">
        <Parameters><Parameter Name="P" TagType="Base" DataType="DINT" Usage="Input">${unknown('DefaultData')}</Parameter></Parameters>
        <LocalTags><LocalTag Name="L" DataType="DINT">${unknown('DefaultData')}</LocalTag></LocalTags>
      </AddOnInstructionDefinition></AddOnInstructionDefinitions>
      <Tags><Tag Name="T" TagType="Base" DataType="DINT">${unknown('Data')}</Tag></Tags>
      <Programs><Program Name="Main">
        <Parameters><Parameter Name="Q" TagType="Base" DataType="DINT" Usage="Input">${known('DefaultData')}${unknown('DefaultData')}</Parameter></Parameters>
        <LocalTags><LocalTag Name="M" DataType="DINT">${unknown('DefaultData')}</LocalTag></LocalTags>
      </Program></Programs>`);
    const found = (warnings ?? []).filter(warning => warning.message.includes('contains unsupported Decorated data node Other.'));
    expect(found.map(warning => warning.location?.path?.replace('/RSLogix5000Content/Controller[1]/', '')).sort()).toEqual([
      'AddOnInstructionDefinitions[1]/AddOnInstructionDefinition[1]/LocalTags[1]/LocalTag[1]/DefaultData[1]/Other[1]',
      'AddOnInstructionDefinitions[1]/AddOnInstructionDefinition[1]/Parameters[1]/Parameter[1]/DefaultData[1]/Other[1]',
      'Programs[1]/Program[1]/LocalTags[1]/LocalTag[1]/DefaultData[1]/Other[1]',
      'Programs[1]/Program[1]/Parameters[1]/Parameter[1]/DefaultData[2]/Other[1]',
      'Tags[1]/Tag[1]/Data[1]/Other[1]',
    ]);
  });

  it('leaves out a whole number that it cannot read and warns about it', () => {
    const { data, warnings } = parse(`<Tasks><Task Name="Fast" Type="PERIODIC" Rate="1.5" Priority="99999999999999999999" Watchdog="500"/></Tasks>
      <Programs><Program Name="Main" MaxScanTime="none"/></Programs>`);
    expect(data!.tasks[0]).toMatchObject({ name: 'Fast', watchdog: 500 });
    expect(data!.tasks[0]).not.toHaveProperty('rate');
    expect(data!.tasks[0]).not.toHaveProperty('priority');
    expect(data!.programs[0]).not.toHaveProperty('maxScanTime');
    expect((warnings ?? []).filter(warning => warning.code?.endsWith('_NUMERIC_VALUE')).map(warning => warning.location?.path?.split('/').pop()).sort())
      .toEqual(['@MaxScanTime', '@Priority', '@Rate']);
  });

  it('lists each place that uses a data type once', () => {
    const { data } = parse(`<Tags>${['A', 'B'].map(name => `<Tag Name="${name}" TagType="Base" DataType="DINT">
      <Data Format="Decorated"><DataValue DataType="DINT" Radix="Decimal" Value="1"/></Data></Tag>`).join('')}</Tags>`);
    const provenance = data!.dataTypeCatalog!.find(type => type.name === 'DINT')!.provenance!;
    expect(provenance.filter(place => place.startsWith('Tags/'))).toEqual(['Tags/A', 'Tags/B']);
  });
});
