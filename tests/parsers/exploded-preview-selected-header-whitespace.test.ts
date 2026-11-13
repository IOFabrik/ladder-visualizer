import { describe, expect, it } from 'vitest';
import { loadExplodedPreviewDeclaration, loadExplodedPreviewProperties, parseDocumentString } from '../../src';
import { encode, indexed, ownerPath, root } from './selected-declaration-fixtures';

const whitespace = [
  ['literal tab', 'a\tb', 'a b'], ['literal LF', 'a\nb', 'a b'], ['literal CRLF', 'a\r\nb', 'a b'],
  ['numeric tab', 'a&#9;b', 'a&#x9;b'], ['numeric LF', 'a&#10;b', 'a&#xA;b'], ['numeric CR', 'a&#13;b', 'a&#xD;b'],
] as const;
const tagPath = `${root}/Tags/Value.xml`;
const typePath = `${root}/DataTypes/Custom.xml`;
const taskPath = `${root}/Tasks/T.xml`;
const tag = (value: string, dataType = 'DINT') => `<Tag Name="Value" TagType="Base" DataType="${dataType}" Vendor="${value}"><Data Format="Decorated"><DataValue DataType="DINT" Value="42"/></Data></Tag>`;
const type = (value: string) => `<DataType Name="Custom" Family="NoFamily" Class="User" Vendor="${value}"><Members><Member Name="Value" DataType="DINT" Dimension="0"/></Members></DataType>`;
const task = (value: string) => `<Task Name="T" Type="CONTINUOUS" Vendor="${value}"><ScheduledPrograms/></Task>`;
function originalAttribute(xml: string, family: 'Tag' | 'DataType' | 'Task') {
  const container = family === 'Tag' ? 'Tags' : family === 'DataType' ? 'DataTypes' : 'Tasks';
  const document = parseDocumentString(`<RSLogix5000Content SchemaRevision="1.0" SoftwareRevision="35.00" TargetType="Controller" TargetName="C"><Controller Name="C"><${container}>${xml}</${container}></Controller></RSLogix5000Content>`, 'l5x').data!;
  return document.sourceElements!.find(element => element.name === family)!.attributes.Vendor;
}

describe('selected preview header XML attribute semantics', () => {
  it.each(whitespace)('accepts %s declaration metadata without changing exported attribute evidence', async (_label, value, canonical) => {
    const xml = tag(value), input = await indexed({ [tagPath]: xml });
    const entry = input.index.declarations.find(entry => entry.name === 'Value')!;
    expect(entry.attributes.Vendor).toBe(canonical);
    const result = await loadExplodedPreviewDeclaration(input.source, input.index, entry);
    expect(result.model).toMatchObject({ kind: 'tag', value: { name: 'Value', value: 42 } });
    expect(result.sourceElements?.find(element => element.sourcePath === result.sourceElementPath)?.attributes.Vendor).toBe(originalAttribute(xml, 'Tag'));
    expect(result.sourcePath).toBe(tagPath);
    expect(input.reads).toEqual([tagPath]);
  });

  it.each(whitespace)('accepts %s selected task properties and preserves source attribution', async (_label, value, canonical) => {
    const xml = task(value), input = await indexed({ [taskPath]: xml });
    input.source.readXmlProperties = async path => { expect(path).toBe(taskPath); return encode(xml); };
    const entry = input.index.propertyEntries!.find(entry => entry.kind === 'task')!;
    expect(entry.attributes.Vendor).toBe(canonical);
    const result = await loadExplodedPreviewProperties(input.source, input.index, entry);
    expect(result.model).toMatchObject({ kind: 'task', value: { name: 'T', type: 'Continuous' } });
    expect(result.sourceElements?.find(element => element.sourcePath === result.sourceElementPath)?.attributes.Vendor).toBe(originalAttribute(xml, 'Task'));
    expect(result.sourcePath).toBe(taskPath);
    expect(input.reads).toEqual([]);
  });

  it.each(whitespace)('accepts %s selected datatype headers and required definition headers', async (_label, value) => {
    const xml = type(value), input = await indexed({ [typePath]: xml, [tagPath]: tag('ordinary', 'Custom') });
    const declaration = input.index.declarations.find(entry => entry.kind === 'dataType')!;
    const selected = await loadExplodedPreviewDeclaration(input.source, input.index, declaration);
    expect(selected.model).toMatchObject({ kind: 'dataType', value: { name: 'Custom', members: [expect.objectContaining({ name: 'Value', dataType: 'DINT' })] } });
    expect(selected.sourceElements?.find(element => element.sourcePath === selected.sourceElementPath)?.attributes.Vendor).toBe(originalAttribute(xml, 'DataType'));
    input.reads.length = 0;
    const selectedTag = await loadExplodedPreviewDeclaration(input.source, input.index, input.index.declarations.find(entry => entry.kind === 'tag')!);
    expect(selectedTag.dataTypeCatalog).toContainEqual(expect.objectContaining({ name: 'Custom', members: [expect.objectContaining({ name: 'Value', dataType: 'DINT' })] }));
    expect(selectedTag.diagnostics).not.toContainEqual(expect.objectContaining({ code: 'UNAVAILABLE_PREVIEW_DATATYPE_CONTEXT' }));
    expect(input.reads).toEqual([tagPath, typePath]);
  });

  it('uses the same semantics for a selected inline parameter without reading unrelated defaults', async () => {
    const path = ownerPath('P');
    const input = await indexed({ [path]: '<Program Name="P"><Parameters><Parameter Name="Selected" DataType="DINT" Usage="Input" Vendor="a\tb"/><Parameter Name="Other" DataType="DINT" Usage="Input"><DefaultData>unrelated</DefaultData></Parameter></Parameters></Program>' });
    const result = await loadExplodedPreviewDeclaration(input.source, input.index, input.index.declarations.find(entry => entry.name === 'Selected')!);
    expect(result.model).toMatchObject({ kind: 'programParameter', value: { name: 'Selected', dataType: 'DINT' } });
    expect(result.sourceElements?.find(element => element.sourcePath === result.sourceElementPath)?.attributes.Vendor).toBe('a\tb');
    expect(input.reads).toEqual([]);
    expect(input.projections.map(entry => entry.name)).toEqual(['Selected']);
  });

  it.each(['declaration', 'properties'] as const)('keeps numeric whitespace references distinct from literal spaces in %s headers', async family => {
    const xml = family === 'declaration' ? tag('a&#9;b') : task('a&#9;b');
    const path = family === 'declaration' ? tagPath : taskPath;
    const input = await indexed({ [path]: xml });
    const changed = xml.replace('a&#9;b', 'a b').padEnd(xml.length, ' ');
    if (family === 'declaration') {
      const read = input.source.readBytes;
      input.source.readBytes = (path, range) => path === tagPath ? Promise.resolve(encode(changed).slice(range.offset, range.offset + range.length)) : read(path, range);
      const result = await loadExplodedPreviewDeclaration(input.source, input.index, input.index.declarations[0]);
      expect(result.model).toBeUndefined();
      expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'UNREADABLE_PREVIEW_DECLARATION' }));
    } else {
      input.source.readXmlProperties = async () => encode(changed);
      const result = await loadExplodedPreviewProperties(input.source, input.index, input.index.propertyEntries!.find(entry => entry.kind === 'task')!);
      expect(result.model).toBeUndefined();
      expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'UNREADABLE_PREVIEW_PROPERTIES' }));
    }
  });

  it('still rejects known declaration and property header mismatches', async () => {
    const xml = tag('a\tb'), input = await indexed({ [tagPath]: xml, [taskPath]: task('a\tb') });
    const read = input.source.readBytes;
    input.source.readBytes = (path, range) => path === tagPath
      ? Promise.resolve(encode(xml.replace('DataType="DINT"', 'DataType="REAL"')).slice(range.offset, range.offset + range.length)) : read(path, range);
    expect((await loadExplodedPreviewDeclaration(input.source, input.index, input.index.declarations.find(entry => entry.kind === 'tag')!)).model).toBeUndefined();
    input.source.readXmlProperties = async () => encode(task('a\tb').replace('Type="CONTINUOUS"', 'Type="PERIODIC"'));
    expect((await loadExplodedPreviewProperties(input.source, input.index, input.index.propertyEntries!.find(entry => entry.kind === 'task')!)).model).toBeUndefined();
  });
});
