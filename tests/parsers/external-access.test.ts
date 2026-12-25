import { describe, expect, it } from 'vitest';
import { indexExplodedPreview, loadExplodedPreviewDeclaration, parseDocumentString } from '../../src';
import { parseController } from '../parse-controller';
import { previewFiles, previewRoot, previewSource } from '../preview-source';

/** Every kind of declaration that has an access, with the same value. */
const source = (attribute: string) => `<RSLogix5000Content SoftwareRevision="34.01" TargetType="Controller" TargetName="C"><Controller Name="C">
<DataTypes><DataType Name="Type" Class="User"><Members><Member Name="Field" DataType="DINT" Dimension="0"${attribute}/></Members></DataType></DataTypes>
<AddOnInstructionDefinitions><AddOnInstructionDefinition Name="Valve"><Parameters><Parameter Name="In" DataType="BOOL" Usage="Input"${attribute}/></Parameters><LocalTags><LocalTag Name="State" DataType="DINT"${attribute}/></LocalTags></AddOnInstructionDefinition></AddOnInstructionDefinitions>
<Tags><Tag Name="Speed" TagType="Base" DataType="DINT"${attribute}/></Tags>
<Programs><Program Name="Main"><Parameters><Parameter Name="Start" DataType="BOOL" Usage="Input"${attribute}/></Parameters><Tags><Tag Name="Count" TagType="Base" DataType="DINT"${attribute}/></Tags><LocalTags><LocalTag Name="Step" DataType="DINT"${attribute}/></LocalTags></Program></Programs>
</Controller></RSLogix5000Content>`;
const access = (attribute: string) => {
  const { data } = parseController(source(attribute)), [program] = data!.programs, aoi = data!.aois[0];
  return { member: data!.dataTypes.find(type => type.name === 'Type')!.members[0].externalAccess, parameter: aoi.parameters[0].externalAccess, local: aoi.localTags[0].externalAccess,
    tag: data!.tags[0].externalAccess, programParameter: program.parameters![0].externalAccess, programTag: program.tags[0].externalAccess, programLocal: program.localTags[0].externalAccess };
};
const all = (value?: string) => ({ member: value, parameter: value, local: value, tag: value, programParameter: value, programTag: value, programLocal: value });
const warnings = (attribute: string) => parseDocumentString(source(attribute)).warnings?.filter(warning => warning.code === 'UNSUPPORTED_L5X_EXTERNAL_ACCESS') ?? [];

describe('external access', () => {
  it.each([['Read/Write', 'ReadWrite'], ['Read Only', 'ReadOnly'], ['None', 'None']])('reads %s', (exported, normalized) => {
    expect(access(` ExternalAccess="${exported}"`)).toEqual(all(normalized));
    expect(warnings(` ExternalAccess="${exported}"`)).toEqual([]);
  });

  it('keeps the meaning of a missing attribute', () => {
    expect(access('')).toEqual({ ...all(undefined), member: 'ReadWrite', parameter: 'ReadWrite', local: 'ReadWrite' });
    expect(warnings('')).toEqual([]);
  });

  it('leaves an unknown value empty and names the item and the value', () => {
    expect(access(' ExternalAccess="Write Only"')).toEqual(all(undefined));
    expect(warnings(' ExternalAccess="Write Only"').map(warning => warning.message)).toEqual([
      'Tag Speed', 'Tag Count', 'Program parameter Start', 'Program local tag Step', 'AOI parameter In', 'AOI local tag State', 'Data type Type member Field',
    ].map(label => `${label} has the unknown external access "Write Only".`));
    expect(warnings(' ExternalAccess="Write Only"')[0].location).toEqual({ path: '/RSLogix5000Content/Controller[1]/Tags[1]/Tag[1]/@ExternalAccess' });
    expect(parseDocumentString(source(' ExternalAccess="Write Only"')).status).toBe('partial');
  });

  it.each([
    ['Tags/Speed.xml', '<Tag Name="Speed" TagType="Base" DataType="DINT" ExternalAccess="Write Only"/>', 'Tag Speed'],
    ['DataTypes/Type.xml', '<DataType Name="Type" Class="User"><Members><Member Name="Field" DataType="DINT" Dimension="0" ExternalAccess="Write Only"/></Members></DataType>', 'Data type Type member Field'],
  ])('names the item and the value of the selected preview file %s', async (file, xml, label) => {
    const path = `${previewRoot}/${file}`, preview = previewSource(previewFiles({ [path]: xml }));
    const index = await indexExplodedPreview(preview);
    const result = await loadExplodedPreviewDeclaration(preview, index, index.declarations.find(item => item.sourcePath === path)!);
    expect(result.model).toBeDefined();
    expect(result.diagnostics.filter(issue => issue.code === 'UNSUPPORTED_PREVIEW_EXTERNAL_ACCESS')).toEqual([
      { code: 'UNSUPPORTED_PREVIEW_EXTERNAL_ACCESS', path, message: `${label} has the unknown external access "Write Only".` }]);
  });
});
