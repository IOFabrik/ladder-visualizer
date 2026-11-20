import { describe, expect, it } from 'vitest';
import { SaxesParser } from 'saxes';
import { indexExplodedPreview, loadExplodedPreviewDeclaration, loadExplodedPreviewProperties } from '../../src';
import { element, encode, fixture, indexed, oracle, ownerPath, preview, root } from './selected-declaration-fixtures';
import { indexedProperties } from './selected-property-fixtures';

function metadataProjection(xml: string, paths: readonly string[]) {
  const parser = new SaxesParser({ xmlns: false });
  const frames: { path: string; retained: boolean; name: string }[] = [];
  let output = '';
  const escaped = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  parser.on('opentag', tag => {
    const parent = frames.at(-1);
    const path = !parent ? '' : parent.path ? `${parent.path}/${tag.name}` : tag.name;
    const retained = !parent || paths.some(selected => selected === path || selected.startsWith(path + '/'));
    frames.push({ path, retained, name: tag.name });
    if (retained) output += `<${tag.name}${Object.entries(tag.attributes).map(([name,value]) => ` ${name}="${escaped(String(value))}"`).join('')}>`;
  });
  parser.on('closetag', () => { const frame = frames.pop()!; if (frame.retained) output += `</${frame.name}>`; });
  parser.write(xml).close();
  return output;
}

describe('bounded ACD browse selection metadata', () => {
  it('projects only motion relationships and keeps explicit empty, named and unavailable membership distinct', async () => {
    const tag = (name: string, type: string, data: string) => `<Tag Name="${name}" TagType="Base" DataType="${type}">${data}</Tag>`;
    const input = preview({
      [`${root}/Tags/Group.xml`]: tag('Group', 'MOTION_GROUP', '<Data Format="MotionGroup"><MotionGroupParameters CoarseUpdatePeriod="010.0"/></Data>'),
      [`${root}/Tags/Axis.xml`]: tag('Axis', 'AXIS_VIRTUAL', '<Data Format="Axis"><AxisParameters MotionGroup="Group" Future="must not transfer"/></Data>'),
      [`${root}/Tags/Coordinate.xml`]: tag('Coordinate', 'COORDINATE_SYSTEM', '<Data Format="CoordinateSystem"><CoordinateSystemParameters MotionGroupInstance="Missing"/></Data>'),
      [`${root}/Tags/Free.xml`]: tag('Free', 'AXIS_VIRTUAL', '<Data Format="Axis"><AxisParameters MotionGroup=""/></Data>'),
      [`${root}/Tags/Unknown.xml`]: tag('Unknown', 'AXIS_VIRTUAL', '<Data Format="Axis"><AxisParameters/></Data>'),
      [`${root}/Tags/Plain.xml`]: tag('Plain', 'DINT', `<Data Format="L5K"><![CDATA[${'unrelated body '.repeat(10000)}]]></Data>`),
    });
    const requests: {path:string; paths: readonly string[]}[] = [];
    input.source.readXmlMetadata = async (path, paths) => {
      requests.push({ path, paths });
      return encode(metadataProjection(input.files[path], paths));
    };
    const index = await indexExplodedPreview(input.source);
    expect(index.available).toBe(true);
    expect(Object.fromEntries(index.declarations.map(entry => [entry.name, entry.motion]))).toMatchObject({
      Group: { kind: 'group', membership: 'unavailable' },
      Axis: { kind: 'axis', membership: 'named', groupName: 'Group' },
      Coordinate: { kind: 'coordinateSystem', membership: 'named', groupName: 'Missing' },
      Free: { kind: 'axis', membership: 'ungrouped' },
      Unknown: { kind: 'axis', membership: 'unavailable' },
      Plain: undefined,
    });
    expect(input.reads.filter(path => path.includes('/Tags/'))).toEqual([]);
    expect(requests.filter(request => request.path.includes('/Tags/')).map(request => request.path).sort()).toEqual(
      ['Axis','Coordinate','Free','Group','Unknown'].map(name => `${root}/Tags/${name}.xml`).sort());
    expect(JSON.stringify(index)).not.toContain('unrelated body');
    expect(JSON.stringify(index)).not.toContain('must not transfer');
  });

  it('loads only the required datatype closure and keeps unavailable type context independent from selected values', async () => {
    const input = await indexed({
      [`${root}/Tags/Payload.xml`]: '<Tag Name="Payload" TagType="Base" DataType="Outer"><Data Format="Decorated"><Structure DataType="Outer"><StructureMember Name="Child" DataType="Inner"><DataValueMember Name="Value" DataType="DINT" Value="42"/></StructureMember></Structure></Data></Tag>',
      [`${root}/Tags/Unrelated.xml`]: `<Tag Name="Unrelated" DataType="UnrelatedType"><Data>${'unrelated body '.repeat(10000)}</Data></Tag>`,
      [`${root}/DataTypes/Outer.xml`]: '<DataType Name="Outer" Family="NoFamily" Class="User"><Members><Member Name="Child" DataType="Inner" Dimension="0" Radix="NullType" Hidden="false" ExternalAccess="Read/Write"/></Members></DataType>',
      [`${root}/DataTypes/Inner.xml`]: '<DataType Name="Inner" Family="NoFamily" Class="User"><Members><Member Name="Value" DataType="DINT" Dimension="0" Radix="Decimal" Hidden="false" ExternalAccess="Read/Write"/></Members></DataType>',
      [`${root}/DataTypes/UnrelatedType.xml`]: '<DataType Name="UnrelatedType"><Members><Member Name="Secret" DataType="REAL"/></Members></DataType>',
    });
    const result = await loadExplodedPreviewDeclaration(input.source, input.index, input.index.declarations.find(entry => entry.name === 'Payload')!);
    expect(result.model).toMatchObject({ kind: 'tag', value: { name:'Payload' } });
    expect(result.dataTypeCatalog).toEqual(expect.arrayContaining([
      expect.objectContaining({ name:'Outer', members: expect.arrayContaining([expect.objectContaining({ name:'Child', dataType:'Inner' })]) }),
      expect.objectContaining({ name:'Inner', members: expect.arrayContaining([expect.objectContaining({ name:'Value', dataType:'DINT' })]) }),
    ]));
    expect(result.dataTypeCatalog?.some(type => type.name === 'UnrelatedType')).toBe(false);
    expect(input.reads).toEqual([`${root}/Tags/Payload.xml`, `${root}/DataTypes/Outer.xml`, `${root}/DataTypes/Inner.xml`]);
    expect(JSON.stringify(result)).not.toContain('unrelated body');
  });

  it.each([33,34,35])('retains the required raw UDT array catalog and packed BIT members in v%i', async version => {
    const xml = fixture(`raw-udt-array-v${version}`), expected = oracle(xml);
    const files = Object.fromEntries([
      ...expected.programs[0].tags.map(tag => [`${root}/Programs/MainProgram/Tags/${tag.name}.xml`, element(xml,'Tag',tag.name)]),
      [ownerPath('MainProgram'), '<Program Name="MainProgram"><Tags/></Program>'],
      ...expected.dataTypes.map(type => [`${root}/DataTypes/${type.name}.xml`, element(xml,'DataType',type.name)]),
    ]);
    const input = await indexed(files, `${version}.00`);
    const declaration = input.index.declarations.find(entry => entry.kind === 'tag')!;
    const result = await loadExplodedPreviewDeclaration(input.source,input.index,declaration);
    expect(result.model).toMatchObject({kind:'tag',value:{name:declaration.name}});
    expect(result.dataTypeCatalog).toEqual(expect.arrayContaining([
      expect.objectContaining({name:'SOE_Data',members:expect.arrayContaining([expect.objectContaining({name:'Enabled',dataType:'BIT',storageTarget:'ZZZZZZZZZZSOE_Data0',bitNumber:0})])}),
      expect.objectContaining({name:'BIT',resolution:'Atomic',members:[]}),
      expect.objectContaining({name:'InnerType'}),
    ]));
    expect(result.diagnostics).not.toContainEqual(expect.objectContaining({code:'UNAVAILABLE_PREVIEW_DATATYPE_CONTEXT'}));
  });

  it.each(['root', 'member'] as const)('rejects oversized raw-only %s arrays without dropping original access', async kind => {
    const input = await indexed({
      [`${root}/Tags/Payload.xml`]: `<Tag Name="Payload" TagType="Base" DataType="Outer"${kind === 'root' ? ' Dimensions="1000000000"' : ''}><Data Format="L5K"><![CDATA[[]]]></Data></Tag>`,
      [`${root}/DataTypes/Outer.xml`]: `<DataType Name="Outer" Family="NoFamily" Class="User"><Members><Member Name="Huge" DataType="DINT" Dimension="${kind === 'member' ? 1000000000 : 0}"/></Members></DataType>`,
    });
    const declaration = input.index.declarations.find(entry => entry.name === 'Payload')!;
    const result = await loadExplodedPreviewDeclaration(input.source, input.index, declaration);
    expect(result.model).toBeUndefined();
    expect(result.sourcePath).toBe(declaration.sourcePath);
    // An early limit rejection can precede the optional attribute projection.
    // The independent original reader must still preserve every captured byte.
    const original = encode(input.files[declaration.sourcePath]);
    await expect(input.source.readBytes(declaration.sourcePath, { offset: 0, length: original.length })).resolves.toEqual(original);
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code:'OVERSIZED_PREVIEW_DECLARATION' }));
    expect(input.index.available).toBe(true);
  });

  it('rejects an oversized decorated array even when the Tag has no dimensions', async () => {
    const input = await indexed({ [`${root}/Tags/Huge.xml`]: `<Tag Name="Huge" TagType="Base" DataType="DINT"><Data Format="Decorated"><Array DataType="DINT" Dimensions="20000">${Array.from({length:16400}, (_,index) => `<Element Index="[${index}]" Value="0"/>`).join('')}</Array></Data></Tag>` });
    const result = await loadExplodedPreviewDeclaration(input.source, input.index, input.index.declarations[0]);
    expect(result.model).toBeUndefined();
    expect(result.diagnostics).toContainEqual(expect.objectContaining({code:'OVERSIZED_PREVIEW_DECLARATION'}));
    expect(result.sourcePath).toBe(`${root}/Tags/Huge.xml`);
  });

  it('exposes only exported attributes and labels declaration projections as a partial source index', async () => {
    const path = ownerPath('P');
    const input = await indexed({ [path]: '<Program Name="P"><Parameters><Parameter Name="Earlier" DataType="DINT" Usage="Input"/><Parameter Name="Selected" DataType="REAL" Usage="Output" Future="0001"><Description>Selected only</Description></Parameter></Parameters></Program>' });
    const selected = input.index.declarations.find(entry => entry.name === 'Selected')!;
    const result = await loadExplodedPreviewDeclaration(input.source, input.index, selected);
    expect(result.sourcePath).toBe(path);
    expect(result.sourceIndexComplete).toBe(false);
    expect(result.sourceElements?.find(element => element.sourcePath === result.sourceElementPath)?.attributes).toEqual({ Name:'Selected', DataType:'REAL', Usage:'Output', Future:'0001' });
    expect(result.sourceElements?.some(element => element.attributes.Name === 'Earlier')).toBe(false);
    expect(result.sourceElements?.some(element => 'Visible' in element.attributes)).toBe(false);
  });

  it('preserves nested module exported attributes from the selected projection without normalized defaults', async () => {
    const input = await indexedProperties('<RSLogix5000Content SoftwareRevision="35.00" TargetType="Controller" TargetName="C"><Controller Name="C"><Modules><Module Name="Device" CatalogNumber="1756-EN2T" Future="0001"><Ports><Port Id="1" Type="Ethernet" Address="10.0.0.1" FuturePort=""/></Ports><Communications><Connections><Connection Name="Link" InputTagSuffix="I" FutureConnection="002"/></Connections></Communications></Module></Modules></Controller></RSLogix5000Content>');
    const selected = input.index.propertyEntries!.find(entry => entry.kind === 'module')!;
    const result = await loadExplodedPreviewProperties(input.source, input.index, selected);
    expect(result.sourceIndexComplete).toBe(false);
    expect(result.sourceElements?.find(element => element.sourcePath === result.sourceElementPath)?.attributes).toEqual({ Name:'Device', CatalogNumber:'1756-EN2T', Future:'0001' });
    expect(result.sourceElements?.find(element => element.name === 'Port')?.attributes).toMatchObject({ Address:'10.0.0.1', FuturePort:'' });
    expect(result.sourceElements?.find(element => element.name === 'Connection')?.attributes.FutureConnection).toBe('002');
    expect(result.sourceElements?.some(element => 'Inhibited' in element.attributes)).toBe(false);
    expect(input.reads).toEqual([]);
  });
});
