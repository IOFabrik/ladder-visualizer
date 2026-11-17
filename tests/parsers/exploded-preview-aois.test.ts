import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { openExplodedPreview, parseDocumentString, type ParseResult, type PlcDocument } from '../../src';
import { openedPreviewStates } from '../../src/parsers/exploded-preview/open-exploded-preview';

const root = 'RSLogix5000Content', skeleton = `${root}/${root}.xml`, optionsPath = `${root}/export-options.yaml`;
const options = 'schema_version: 2\nserialization_format: Xml\nxml_attribute_per_line: false\nomit_export_date: true\nunsafe_skip_dependency_check: false\n';
const encode = (text: string) => new TextEncoder().encode(text);
const hash = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
const dir = (name: string) => `${root}/AddOnInstructionDefinitions/${name}`;
const descriptor = (name: string, stem = name) => `${dir(name)}/${stem}.xml`;
const routine = (name: string) => `${dir(name)}/Routines/Logic.xml`;
const envelope = (body: string) => `<RSLogix5000Content TargetType="Controller" TargetName="Fixture" SoftwareRevision="34.01"><Controller Name="Fixture" ProcessorType="1756-L73">${body}</Controller></RSLogix5000Content>`;
const logic = (text: string) => `<Routine Name="Logic" Type="RLL"><RLLContent><Rung Number="99" Type="N"><Text><![CDATA[${text}]]></Text></Rung></RLLContent></Routine>`;
const owner = (name: string) => `<AddOnInstructionDefinition Name="${name}" Revision="1.0"><Parameters/><LocalTags/><Routines/></AddOnInstructionDefinition>`;
function source(files: Record<string, string>, reverse = false) {
  const bytes = Object.fromEntries(Object.entries({ [skeleton]: envelope('<AddOnInstructionDefinitions/><Programs/>'), [optionsPath]: options, ...files })
    .map(([path, text]) => [path, encode(text)]));
  const manifest = { schemaVersion: 2, source: { path: 'Fixture.ACD', sizeBytes: 0, sha256: hash(new Uint8Array()) },
    generator: { helperVersion: 'test', vendorRevision: '923a9675a53637515c8a5088ff7eed41a9b3eb82', formatVersion: 2, configurationSha256: hash(bytes[optionsPath]) },
    files: Object.entries(bytes).map(([path, data]) => ({ path, sizeBytes: data.byteLength, sha256: hash(data) })) };
  bytes['manifest.json'] = encode(JSON.stringify(manifest));
  const entries = Object.entries(bytes).map(([path, data]) => ({ path, sizeBytes: data.byteLength }));
  return { entries: reverse ? entries.reverse() : entries, readBytes: async (path: string) => bytes[path] };
}
const comparable = (result: ParseResult<PlcDocument>) => ({ success: result.success, status: result.status,
  warnings: result.warnings?.map(warning => warning.code), data: result.data });

const healthyProgramPath = `${root}/Programs/HealthySibling/HealthySibling.xml`;
const healthyRoutinePath = `${root}/Programs/HealthySibling/Routines/Logic.xml`;
const healthyFiles = {
  [healthyProgramPath]: '<Program Name="HealthySibling" MainRoutineName="Logic"><Routines/></Program>',
  [healthyRoutinePath]: logic('NOP();'),
};
function expectHealthyProgram(revision: Awaited<ReturnType<typeof openExplodedPreview>>) {
  expect(revision.parseResult.success).toBe(true);
  expect(revision.parseResult.status).toBe('partial');
  const resources = revision.parseResult.data!.resources;
  const program = resources.find(resource => resource.kind === 'program' && resource.data.name === 'HealthySibling')!;
  expect(program).toBeDefined();
  const routine = resources.find(resource => resource.kind === 'routine' && resource.ownerId === program.id)!;
  expect(routine.data).toMatchObject({ name: 'Logic' });
  expect(revision.resolveSource(routine.sourcePath).map(origin => origin.filePath)).toEqual([healthyRoutinePath]);
  expect(revision.ownersOf(healthyRoutinePath).some(resource => resource.id === routine.id)).toBe(true);
}

describe('public exploded AOI owner assembly', () => {
  it('attaches three same-named Logic routines to the program and two distinct AOIs with independent origins', async () => {
    const program = `${root}/Programs/P/P.xml`, programRoutine = `${root}/Programs/P/Routines/Logic.xml`;
    const files = { [program]: '<Program Name="P" MainRoutineName="Logic"><Routines/></Program>', [programRoutine]: logic('NOP();'),
      [descriptor('A')]: owner('First'), [routine('A')]: logic('AFI();'),
      [descriptor('B')]: owner('Second'), [routine('B')]: logic('NOP();NOP();') };
    const revision = await openExplodedPreview(source(files));
    expect(revision.integrity.status).toBe('valid');
    expect(revision.diagnostics).toEqual([]);
    expect(revision.parseResult.success).toBe(true);
    const resources = revision.parseResult.data!.resources;
    const owners = [
      { kind: 'program', name: 'P', path: programRoutine, raw: 'NOP();' },
      { kind: 'aoi', name: 'First', path: routine('A'), raw: 'AFI();' },
      { kind: 'aoi', name: 'Second', path: routine('B'), raw: 'NOP();NOP();' },
    ];
    for (const expected of owners) {
      const owning = resources.find(resource => resource.kind === expected.kind && 'name' in resource.data && resource.data.name === expected.name)!;
      expect(owning).toBeDefined();
      const owned = resources.find(resource => resource.kind === 'routine' && resource.ownerId === owning.id)!;
      expect(owned.data).toMatchObject({ name: 'Logic' });
      const rung = resources.find(resource => resource.kind === 'rung' && resource.ownerId === owned.id)!;
      expect(rung.data).toMatchObject({ number: 0, raw: expected.raw });
      expect(revision.resolveSource(rung.sourcePath).map(origin => origin.filePath)).toEqual([expected.path]);
      expect(revision.ownersOf(expected.path).some(resource => resource.id === owned.id)).toBe(true);
      expect(revision.readRaw(expected.path)).toEqual(encode(files[expected.path]));
    }
    const reversed = await openExplodedPreview(source(files, true));
    expect(comparable(reversed.parseResult)).toEqual(comparable(revision.parseResult));
  });

  it('matches the complete native-imploded owner fixture including nonalphabetical declarations and protected evidence', async () => {
    const fixture = new URL('../fixtures/exploded-preview/aoi-owners/', import.meta.url);
    const files = JSON.parse(readFileSync(new URL('source-files.json', fixture), 'utf8')) as Record<string, string>;
    const revision = await openExplodedPreview(source(files));
    const native = parseDocumentString(readFileSync(new URL('reference.L5X', fixture), 'utf8'), 'l5x');
    expect(revision.diagnostics).toEqual([]);
    expect(revision.parseResult.success).toBe(true);
    expect(comparable(revision.parseResult)).toEqual(comparable(native));
    const first = revision.parseResult.data!.resources.find(resource => resource.kind === 'aoi' && resource.data.name === 'First');
    expect(first?.data).toMatchObject({ parameters: [{ name: 'Zulu' }, { name: 'Alpha' }], localTags: [{ name: 'ZLocal' }, { name: 'ALocal' }] });
    expect(revision.parseResult.data!.encodedData.some(payload => payload.attributes.Name === 'Protected')).toBe(true);
    for (const [path, original] of Object.entries(files)) expect(revision.readRaw(path)).toEqual(encode(original));
  });

  it.each([
    ['parameter identity', 'Name="Zulu"', 'Name="Z&#117;lu"', 'Parameter', 'Name', 'Z&#117;lu'],
    ['local-tag identity', 'Name="ZLocal"', 'Name="Z&#76;ocal"', 'LocalTag', 'Name', 'Z&#76;ocal'],
    ['parameter data type', 'DataType="BOOL"', 'DataType="BO&#79;L"', 'Parameter', 'DataType', 'BO&#79;L'],
    ['decorated default value', 'Value="7"', 'Value="&#55;"', 'DataValue', 'Value', '&#55;'],
  ])('matches native supported declarations for numeric references in %s without rewriting physical evidence', async (_label, original, replacement, element, attribute, physical) => {
    const fixture = new URL('../fixtures/exploded-preview/aoi-owners/', import.meta.url);
    const files = JSON.parse(readFileSync(new URL('source-files.json', fixture), 'utf8')) as Record<string, string>;
    const path = descriptor('A');
    expect(files[path]).toContain(original);
    files[path] = files[path].replace(original, replacement);
    const revision = await openExplodedPreview(source(files));
    const native = parseDocumentString(readFileSync(new URL('reference.L5X', fixture), 'utf8'), 'l5x');
    expect(revision.diagnostics).toEqual([]);
    expect(revision.parseResult.success).toBe(true);
    const actual = revision.parseResult.data!, expected = native.data!;
    expect(actual.resources.map(resource => resource.data)).toEqual(expected.resources.map(resource => resource.data));
    expect(revision.parseResult.status).toBe(native.status);
    expect(revision.parseResult.warnings?.map(item => item.code)).toEqual(native.warnings?.map(item => item.code));
    // Native load/save canonicalizes logical headers too; original spellings
    // belong to the retained file and its physical origins.
    expect(comparable(revision.parseResult)).toEqual(comparable(native));
    const state = openedPreviewStates.get(revision)!;
    const preserved = state.assembly!.files.get(path)!.sourceElements.find(header => header.name === element && header.attributes[attribute] === physical)!;
    expect(preserved).toBeDefined();
    const [logicalPath, origin] = [...state.origins!].find(([, item]) => !('kind' in item) && item.path === path && item.sourceElement === preserved)!;
    expect('kind' in origin ? undefined : origin.sourceElement.attributes[attribute]).toBe(physical);
    expect(revision.resolveSource(logicalPath)[0]).toMatchObject({ filePath: path, sourcePath: preserved.sourcePath });
    const ordered = [...state.assembly!.origins].find(([, item]) => item.sourceElement === preserved)![0];
    expect((ordered[':@'] as Record<string, unknown>)[`@_${attribute}`]).toBe(physical);
    expect(revision.readRaw(path)).toEqual(encode(files[path]));
  });

  it.each([
    ['real numeric reference', 'First authored &#65;OI owner', 'First authored AOI owner'],
    ['escaped reference text', 'First authored &amp;#65;OI owner', 'First authored &#65;OI owner'],
    ['CDATA reference literal', '<![CDATA[First authored &#65;OI owner]]>', 'First authored &#65;OI owner'],
    ['text whitespace references', 'Before&#13;CR&#10;LF&#9;TAB', 'Before\nCR\nLF\tTAB'],
    ['child-element text boundaries', 'A <Note/> B', 'AB'],
    ['comment text control', 'A <!--keep--> B', 'A  B'],
    ['processing-instruction boundaries', 'A <?keep test?> B', 'AB'],
    ['mixed CDATA control', 'A <![CDATA[ B ]]> C', ' B '],
  ])('interprets inline description %s like the native producer', async (_label, xmlText, expected) => {
    const fixture = new URL('../fixtures/exploded-preview/aoi-owners/', import.meta.url);
    const files = JSON.parse(readFileSync(new URL('source-files.json', fixture), 'utf8')) as Record<string, string>;
    const path = descriptor('A');
    files[path] = files[path].replace('<![CDATA[First authored AOI owner]]>', xmlText);
    const revision = await openExplodedPreview(source(files));
    expect(revision.diagnostics).toEqual([]);
    const first = revision.parseResult.data!.resources.find(resource => resource.kind === 'aoi' && resource.data.name === 'First');
    expect(first?.data).toMatchObject({ description: expected });
    expect(revision.readRaw(path)).toEqual(encode(files[path]));
  });

  it.each([
    ['primitive numeric reference', '<DataValue>&#55;</DataValue>', { kind: 'atomic', value: '7' }],
    ['primitive untrimmed value', '<DataValue>  &#55;  </DataValue>', { kind: 'atomic', value: '  7  ' }],
    ['attributed untrimmed value', '<DataValue DataType="DINT">  &#55;  </DataValue>', { kind: 'atomic', dataType: 'DINT', value: '  7  ' }],
    ['CDATA untrimmed control', '<DataValue><![CDATA[ 7 ]]></DataValue>', { kind: 'atomic', value: ' 7 ' }],
    ['primitive structure member', '<Structure DataType="Fixture"><DataValueMember> &#55; </DataValueMember></Structure>',
      { kind: 'structure', dataType: 'Fixture', members: [{ kind: 'atomic', value: ' 7 ' }] }],
    ['unfamiliar member beside a data value', '<DataValue>7</DataValue><DataValueMember>8</DataValueMember>', { kind: 'atomic', value: '7' }],
    ['unfamiliar data value beside a member', '<Structure DataType="Fixture"><DataValueMember>7</DataValueMember><DataValue>8</DataValue></Structure>',
      { kind: 'structure', dataType: 'Fixture', members: [{ kind: 'atomic', value: '7' }] }],
  ])('preserves native ordered decorated metadata for %s', async (_label, xml, expected) => {
    const fixture = new URL('../fixtures/exploded-preview/aoi-owners/', import.meta.url);
    const files = JSON.parse(readFileSync(new URL('source-files.json', fixture), 'utf8')) as Record<string, string>;
    const path = descriptor('A');
    files[path] = files[path].replace('<DataValue DataType="DINT" Radix="Decimal" Value="7"/>', xml);
    const revision = await openExplodedPreview(source(files));
    expect(revision.diagnostics).toEqual([]);
    const first = revision.parseResult.data!.resources.find(resource => resource.kind === 'aoi' && resource.data.name === 'First');
    if (first?.kind !== 'aoi') throw new Error('Missing First AOI');
    expect(first.data.parameters[1].defaultData![0].values).toEqual([expected]);
    expect(revision.readRaw(path)).toEqual(encode(files[path]));
  });

  it.each(['<EncodedData Name="Protected" EncryptionConfig="7">opaque&amp;<![CDATA[\r\nprotected]]></EncodedData>', '<EncodedData/>'])
    ('preserves protected wildcard descriptors without inventing routine declarations', async xml => {
      const path = descriptor('Protected');
      const revision = await openExplodedPreview(source({ [path]: xml }));
      // The vendor serializer canonicalizes compact empty elements with a space.
      const native = parseDocumentString(envelope(`<AddOnInstructionDefinitions>${xml.replace('<EncodedData/>', '<EncodedData />')}</AddOnInstructionDefinitions><Programs/>`), 'l5x');
      expect(revision.diagnostics).toEqual([]);
      expect(comparable(revision.parseResult)).toEqual(comparable(native));
      expect(revision.readRaw(path)).toEqual(encode(xml));
      expect(revision.parseResult.data!.encodedData).toHaveLength(1);
      const payload = revision.parseResult.data!.encodedData[0];
      expect(revision.resolveSource(payload.sourcePath)[0]).toMatchObject({ filePath: path, sourcePath: '/EncodedData' });
    });

  it.each([
    { files: { [routine('Missing')]: logic('NOP();') }, code: 'MISSING_PREVIEW_AOI_DESCRIPTOR', path: `${dir('Missing')}/Missing.xml` },
    { files: { [descriptor('A', 'Other')]: owner('Other'), [routine('A')]: logic('NOP();') }, code: 'UNEXPECTED_PREVIEW_AOI_DESCRIPTOR', path: descriptor('A', 'Other') },
    { files: { [descriptor('A')]: owner('A'), [`${dir('a')}/Routines/Logic.xml`]: logic('NOP();') }, code: 'AMBIGUOUS_PREVIEW_AOI_DIRECTORY', path: descriptor('A') },
  ])('diagnoses owner failure $code and keeps captured originals', async test => {
    const revision = await openExplodedPreview(source({ ...healthyFiles, ...test.files }));
    expect(revision.integrity.status).toBe('valid');
    expectHealthyProgram(revision);
    expect(revision.diagnostics).toContainEqual(expect.objectContaining({ code: test.code, path: test.path }));
    for (const [path, xml] of Object.entries(test.files)) expect(revision.readRaw(path)).toEqual(encode(xml));
    expect(revision.ownersOf(Object.keys(test.files)[0])).toEqual([]);
  });

  it.each(['<AddOnInstructionDefinition Name="A"/>', '<AddOnInstructionDefinition Name="A"><Routines/><Routines/></AddOnInstructionDefinition>', '<EncodedData Name="A">protected</EncodedData>'])
    ('rejects owned XML without an unambiguous Routines attachment', async xml => {
      const path = routine('A');
      const revision = await openExplodedPreview(source({ ...healthyFiles, [descriptor('A')]: xml, [path]: logic('NOP();') }));
      expectHealthyProgram(revision);
      expect(revision.diagnostics).toContainEqual(expect.objectContaining({ code: 'MISSING_PREVIEW_ATTACHMENT', path }));
      expect(revision.readRaw(path)).toEqual(encode(logic('NOP();')));
    });

  it('selects the physical descriptor stem case-insensitively while keeping its semantic name', async () => {
    const path = descriptor('Physical', 'pHYSICAL');
    const revision = await openExplodedPreview(source({ [path]: owner('Semantic'), [routine('Physical')]: logic('NOP();') }));
    expect(revision.diagnostics).toEqual([]);
    const aoi = revision.parseResult.data!.resources.find(resource => resource.kind === 'aoi');
    expect(aoi?.data).toMatchObject({ name: 'Semantic' });
    expect(revision.resolveSource(aoi!.sourcePath)[0].filePath).toBe(path);
  });
});
