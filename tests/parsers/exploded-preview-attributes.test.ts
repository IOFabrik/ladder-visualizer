import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { compareExplodedPreviews, openExplodedPreview, parseDocumentString, type ParseResult, type PlcDocument } from '../../src';

const root = 'RSLogix5000Content', skeleton = `${root}/${root}.xml`, optionsPath = `${root}/export-options.yaml`;
const options = 'schema_version: 2\nserialization_format: Xml\nxml_attribute_per_line: false\nomit_export_date: true\nunsafe_skip_dependency_check: false\n';
const encode = (text: string) => new TextEncoder().encode(text);
const hash = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
const envelope = (body: string) => `<RSLogix5000Content TargetName="Fixture" TargetType="Controller" SoftwareRevision="34.01"><Controller Name="Fixture">${body}</Controller></RSLogix5000Content>`;
const tag = (name = 'Tag') => `<Tag Name="${name}" TagType="Base" DataType="DINT"><Data Format="Decorated"><DataValue DataType="DINT" Value="7"/></Data></Tag>`;
function source(files: Record<string, string>) {
  const bytes = Object.fromEntries(Object.entries({ [skeleton]: envelope('<Tags/><Programs/>'), [optionsPath]: options, ...files })
    .map(([path, text]) => [path, encode(text)]));
  bytes['manifest.json'] = encode(JSON.stringify({ schemaVersion: 2, source: { path: 'Fixture.ACD', sha256: hash(new Uint8Array()), sizeBytes: 0 },
    generator: { helperVersion: 'test', vendorRevision: '923a9675a53637515c8a5088ff7eed41a9b3eb82', formatVersion: 2, configurationSha256: hash(bytes[optionsPath]) },
    files: Object.entries(bytes).map(([path, data]) => ({ path, sizeBytes: data.byteLength, sha256: hash(data) })) }));
  return { entries: Object.entries(bytes).map(([path, data]) => ({ path, sizeBytes: data.byteLength })), readBytes: async (path: string) => bytes[path] };
}
function controller(result: ParseResult<PlcDocument>) {
  expect(result.success).toBe(true);
  const resource = result.data!.resources.find(item => item.kind === 'controller');
  if (!resource || resource.kind !== 'controller') throw new Error('Missing controller');
  return resource.data;
}
function scoped(scope: string, xml: string) {
  if (scope === 'inline') return { path: skeleton, files: { [skeleton]: envelope(`<Tags>${xml}</Tags><Programs/>`) },
    native: (value: string) => envelope(`<Tags>${value}</Tags><Programs/>`) };
  if (scope === 'program') {
    const path = `${root}/Programs/P/Tags/Tag.xml`;
    return { path, files: { [`${root}/Programs/P/P.xml`]: '<Program Name="P"><Tags/><Routines/></Program>', [path]: xml },
      native: (value: string) => envelope(`<Tags/><Programs><Program Name="P"><Tags>${value}</Tags><Routines/></Program></Programs>`) };
  }
  const path = `${root}/Tags/Tag.xml`;
  return { path, files: { [path]: xml }, native: (value: string) => envelope(`<Tags>${value}</Tags><Programs/>`) };
}

describe('preview semantic attributes retain independent physical evidence', () => {
  it('reports only a byte change for XML-equivalent detached tag names', async () => {
    const path = `${root}/Tags/Tag.xml`;
    const before = await openExplodedPreview(source({ [path]: tag() }));
    const after = await openExplodedPreview(source({ [path]: tag('T&#97;g') }));
    expect(after.integrity.status).toBe('valid');
    expect(controller(after.parseResult).tags[0].name).toBe('Tag');
    const comparison = compareExplodedPreviews(before, after);
    expect(comparison.coverage.typed).toBe('available');
    expect(comparison.typed?.summary.totalChanges).toBe(0);
    expect(comparison.projectFiles.map(file => [file.path, file.kind])).toEqual([[path, 'modified']]);
    expect(after.readRaw(path)).toEqual(encode(tag('T&#97;g')));
  });

  describe.each(['controller', 'program', 'inline'])('%s tags', scope => {
    it.each([
      ['name', 'Name="Tag"', 'Name="T&#97;g"', 'Tag', 'Name', 'T&#97;g'],
      ['tag kind', 'TagType="Base"', 'TagType="B&#97;se"', 'Tag', 'TagType', 'B&#97;se'],
      ['data type', 'DataType="DINT"', 'DataType="D&#73;NT"', 'Tag', 'DataType', 'D&#73;NT'],
      ['decorated value', 'Value="7"', 'Value="&#55;"', 'DataValue', 'Value', '&#55;'],
    ])('matches native typed values for numeric references in %s', async (_label, original, replacement, element, attribute, spelling) => {
      const plain = tag(), xml = plain.replace(original, replacement), fixture = scoped(scope, xml);
      const revision = await openExplodedPreview(source(fixture.files));
      const expected = controller(parseDocumentString(fixture.native(plain), 'l5x'));
      const actual = controller(revision.parseResult);
      expect(scope === 'program' ? actual.programs[0].tags : actual.tags)
        .toEqual(scope === 'program' ? expected.programs[0].tags : expected.tags);
      const header = revision.parseResult.data!.sourceElements!.find(item => item.name === element && item.attributes[attribute] === spelling)!;
      expect(header).toBeDefined();
      expect(revision.resolveSource(`${header.sourcePath}/@${attribute}`)[0])
        .toMatchObject({ filePath: fixture.path, memberPath: `/@${attribute}`, derived: false });
      expect(revision.readRaw(fixture.path)).toEqual(encode(fixture.files[fixture.path]));
    });
  });

  it('interprets descendant UDT and task scheduling attributes before normalization', async () => {
    const type = '<DataType Name="Packet" Family="NoFamily" Class="User"><Members><Member Name="Count" DataType="DINT" Dimension="2"/></Members></DataType>';
    const task = '<Task Name="Main" Type="CONTINUOUS" Priority="1"><ScheduledPrograms><ScheduledProgram Name="P"/></ScheduledPrograms></Task>';
    const files = { [skeleton]: envelope('<DataTypes/><Tasks/><Programs><Program Name="P"><Routines/></Program></Programs>'),
      [`${root}/DataTypes/Packet.xml`]: type.replace('Count', 'C&#111;unt').replace('DINT', 'D&#73;NT').replace('Dimension="2"', 'Dimension="&#50;"'),
      [`${root}/Tasks/Main.xml`]: task.replace('Priority="1"', 'Priority="&#49;"').replace('Name="P"', 'Name="&#80;"') };
    const revision = await openExplodedPreview(source(files));
    const expected = controller(parseDocumentString(envelope(`<DataTypes>${type}</DataTypes><Tasks>${task}</Tasks><Programs><Program Name="P"><Routines/></Program></Programs>`), 'l5x'));
    const actual = controller(revision.parseResult);
    expect(actual.dataTypes.find(item => item.name === 'Packet')).toEqual(expected.dataTypes.find(item => item.name === 'Packet'));
    expect(actual.tasks).toEqual(expected.tasks);
    for (const [path, text] of Object.entries(files)) expect(revision.readRaw(path)).toEqual(encode(text));
  });

  it('interprets skeleton metadata while retaining exact qualified source attributes', async () => {
    const xml = envelope('<Tags/><Programs/>').replace('TargetType="Controller"', 'TargetType="Controll&#101;r"')
      .replace('Controller Name="Fixture"', 'Controller Name="Fixt&#117;re" xmlns:vendor="urn:vendor" vendor:Name="Other&#65;"');
    const revision = await openExplodedPreview(source({ [skeleton]: xml }));
    expect(controller(revision.parseResult).name).toBe('Fixture');
    const header = revision.parseResult.data!.sourceElements!.find(item => item.name === 'Controller')!;
    expect(header.attributes).toMatchObject({ Name: 'Fixt&#117;re', 'vendor:Name': 'Other&#65;' });
    expect(revision.resolveSource(`${header.sourcePath}/@vendor:Name`)[0])
      .toMatchObject({ filePath: skeleton, memberPath: '/@vendor:Name', derived: false });
    expect(revision.readRaw(skeleton)).toEqual(encode(xml));
  });

  it('keeps escaped and decoded references distinct across repeated sibling tags', async () => {
    const xml = `<Tags>${tag('T&#97;g')}${tag('T&amp;#97;g')}</Tags><Programs/>`;
    const revision = await openExplodedPreview(source({ [skeleton]: envelope(xml) }));
    expect(controller(revision.parseResult).tags.map(item => item.name)).toEqual(['Tag', 'T&#97;g']);
    const headers = revision.parseResult.data!.sourceElements!.filter(item => item.name === 'Tag');
    expect(headers).toHaveLength(2);
    for (const [index, header] of headers.entries()) {
      expect(revision.resolveSource(`${header.sourcePath}/@Name`)[0].sourcePath).toContain(`/Tag[${index + 1}]`);
    }
  });

  it.each([
    ['literal TAB', 'A\tB', 'A B'], ['literal CRLF', 'A\r\nB', 'A B'],
    ['referenced TAB', 'A&#9;B', 'A&#x9;B'], ['referenced LF', 'A&#10;B', 'A&#xA;B'],
    ['referenced CR', 'A&#13;B', 'A&#xD;B'],
  ])('matches native serialization for %s without changing original bytes', async (_label, physical, serialized) => {
    const path = `${root}/Tags/Tag.xml`, xml = tag(physical);
    const revision = await openExplodedPreview(source({ [path]: xml }));
    const expected = controller(parseDocumentString(envelope(`<Tags>${tag(serialized)}</Tags><Programs/>`), 'l5x'));
    expect(controller(revision.parseResult).tags).toEqual(expected.tags);
    expect(revision.readRaw(path)).toEqual(encode(xml));
  });

  it('keeps escaped numeric-reference text literal and still detects real tag renames', async () => {
    const path = `${root}/Tags/Tag.xml`, plain = await openExplodedPreview(source({ [path]: tag() }));
    const literal = await openExplodedPreview(source({ [path]: tag('T&amp;#97;g') }));
    expect(controller(literal.parseResult).tags[0].name).toBe('T&#97;g');
    expect(compareExplodedPreviews(plain, literal).typed?.summary.totalChanges).toBe(2);
    const renamed = await openExplodedPreview(source({ [path]: tag('Renamed') }));
    expect(compareExplodedPreviews(plain, renamed).typed?.summary.totalChanges).toBe(2);
  });

  it('leaves opaque wrapper attributes, descendant attributes and payload spellings intact', async () => {
    const path = `${root}/Tags/Protected.xml`;
    const xml = '<EncodedData Name="P&#65;" EncodedType="Tag">raw&amp;\r\n<![CDATA[&#65;]]><Metadata Name="M&#65;"/><EncodedData Name="I&#65;">inner&#65;</EncodedData></EncodedData>';
    const revision = await openExplodedPreview(source({ [path]: xml }));
    const expected = parseDocumentString(envelope(`<Tags>${xml}</Tags><Programs/>`), 'l5x');
    expect(revision.parseResult.success).toBe(true);
    expect(revision.parseResult.data!.encodedData).toEqual(expected.data!.encodedData);
    expect(revision.parseResult.data!.fragments.filter(item => item.reason === 'protected'))
      .toEqual(expected.data!.fragments.filter(item => item.reason === 'protected'));
    for (const name of ['P&#65;', 'M&#65;', 'I&#65;']) {
      const header = revision.parseResult.data!.sourceElements!.find(item => item.attributes.Name === name)!;
      expect(header).toBeDefined();
      expect(revision.resolveSource(`${header.sourcePath}/@Name`)[0]).toMatchObject({ filePath: path, derived: false });
    }
    expect(revision.readRaw(path)).toEqual(encode(xml));
  });
});
