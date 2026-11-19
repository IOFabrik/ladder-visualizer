import { createHash } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import * as sourceLookup from '../../src/parsers/exploded-preview/source-lookup';
import { compareExplodedPreviews, openExplodedPreview, type ExplodedPreviewRevision, type PlcDocument, type PlcResource, type PreviewSource } from '../../src';

// Controlled split-project fixtures exercise failure isolation. They are not Studio export evidence.
const root = 'RSLogix5000Content';
const skeleton = `${root}/${root}.xml`;
const optionsPath = `${root}/export-options.yaml`;
const ownerDirectory = `${root}/Programs/Healthy`;
const descriptor = `${ownerDirectory}/Healthy.xml`;
const rllPath = `${ownerDirectory}/Routines/GoodRLL.xml`;
const stPath = `${ownerDirectory}/Routines/GoodST.xml`;
const sidecar = `${ownerDirectory}/Routines/GoodST.st`;
const fbdPath = `${ownerDirectory}/Routines/GoodFBD.xml`;
const brokenPath = `${ownerDirectory}/Routines/Broken.xml`;
const encode = (text: string) => new TextEncoder().encode(text);
const hash = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
const options = 'schema_version: 2\nserialization_format: Xml\nxml_attribute_per_line: false\nomit_export_date: true\nunsafe_skip_dependency_check: false\n';
const envelope = (body: string, major = 34) => `<RSLogix5000Content SchemaRevision="1.0" SoftwareRevision="${major}.01" TargetName="Fixture" TargetType="Controller"><Controller Name="Fixture" ProcessorType="1756-L73">${body}</Controller></RSLogix5000Content>`;
const routine = (name: string, body = 'XIC(Input)OTE(Output);') => `<Routine Name="${name}" Type="RLL"><RLLContent><Rung Type="N"><Text><![CDATA[${body}]]></Text></Rung></RLLContent></Routine>`;
const fbd = (extra = '') => `<Routine Name="GoodFBD" Type="FBD"><FBDContent SheetSize="A4" SheetOrientation="Landscape"><Sheet Number="1"><IRef ID="0" X="10" Y="20" Operand="Input"/><ORef ID="1" X="100" Y="20" Operand="Output"/><Wire FromID="0" ToID="1"/>${extra}</Sheet></FBDContent></Routine>`;
function healthy(major = 34): Record<string, string | Uint8Array> {
  return {
    [optionsPath]: options,
    [skeleton]: envelope('<DataTypes/><AddOnInstructionDefinitions/><Tags><Tag Name="Input" TagType="Base" DataType="BOOL"/><Tag Name="Output" TagType="Base" DataType="BOOL"/></Tags><Programs/>', major),
    [descriptor]: '<Program Name="Healthy" MainRoutineName="GoodRLL"><Tags/><Routines/></Program>',
    [rllPath]: routine('GoodRLL'),
    [stPath]: '<Routine Name="GoodST" Type="ST"><STContent/></Routine>',
    [sidecar]: 'Output := 2;\r\n',
    [fbdPath]: fbd(),
  };
}
function fixture(files: Record<string, string | Uint8Array>, settings: { missing?: string[]; unreadable?: string[]; corrupt?: string } = {}) {
  const originals = Object.fromEntries(Object.entries(files).map(([path, value]) => [path, typeof value === 'string' ? encode(value) : new Uint8Array(value)]));
  const bytes: Record<string, Uint8Array> = { ...originals };
  bytes['manifest.json'] = encode(JSON.stringify({ schemaVersion: 2,
    fixture: { testGenerated: true }, source: { path: 'Controlled.ACD', sizeBytes: 0, sha256: hash(new Uint8Array()) },
    generator: { helperVersion: 'test', vendorRevision: '923a9675a53637515c8a5088ff7eed41a9b3eb82', formatVersion: 2, configurationSha256: hash(bytes[optionsPath]) },
    files: Object.entries(originals).map(([path, data]) => ({ path, sizeBytes: data.byteLength, sha256: hash(data) })),
  }));
  if (settings.corrupt) bytes[settings.corrupt] = encode('Different bytes after manifest capture');
  const source: PreviewSource = {
    entries: Object.entries(bytes).filter(([path]) => !settings.missing?.includes(path)).map(([path, data]) => ({ path, sizeBytes: data.byteLength })),
    async readBytes(path) {
      if (settings.unreadable?.includes(path)) throw new Error('controlled unreadable file');
      return bytes[path];
    },
  };
  return { source, originals, bytes };
}
function availability(revision: ExplodedPreviewRevision, path: string) {
  const entry = revision.availability?.find(entry => entry.path === path);
  expect(entry, `availability for ${path}`).toBeDefined();
  return entry!;
}
function resources(revision: ExplodedPreviewRevision): PlcDocument['resources'] {
  expect(revision.parseResult.success).toBe(true);
  expect(revision.parseResult.data).toBeDefined();
  return revision.parseResult.data!.resources;
}
function selected(revision: ExplodedPreviewRevision, name: string): Extract<PlcResource, { kind: 'routine' }> {
  const result = resources(revision).find((resource): resource is Extract<PlcResource, { kind: 'routine' }> => resource.kind === 'routine' && resource.data.name === name);
  expect(result, `routine ${name}`).toBeDefined();
  return result!;
}
function expectHealthy(revision: ExplodedPreviewRevision, settings: { omitST?: boolean } = {}) {
  const rll = selected(revision, 'GoodRLL');
  const owner = resources(revision).find(resource => resource.id === rll.ownerId);
  expect(owner).toMatchObject({ kind: 'program', data: { name: 'Healthy', mainRoutineName: 'GoodRLL' } });
  expect(rll.data.rungs[0]).toMatchObject({ number: 0, raw: 'XIC(Input)OTE(Output);' });
  expect(revision.resolveSource(rll.id)).toEqual([expect.objectContaining({ filePath: rllPath, sourcePath: '/Routine', resourceId: rll.id })]);
  expect(revision.ownersOf(rllPath).map(resource => resource.id)).toContain(rll.id);
  const fbdRoutine = selected(revision, 'GoodFBD');
  expect(fbdRoutine.data.fbd?.sheets[0].elements).toEqual(expect.arrayContaining([
    expect.objectContaining({ kind: 'reference', referenceType: 'input', operand: 'Input', ports: ['value'] }),
    expect.objectContaining({ kind: 'reference', referenceType: 'output', operand: 'Output', ports: ['value'] }),
  ]));
  expect(revision.resolveSource(fbdRoutine.id)[0]).toMatchObject({ filePath: fbdPath, sourcePath: '/Routine' });
  expect(revision.parseResult.context?.rll).toMatchObject({ softwareRevision: expect.any(String), processorType: '1756-L73' });
  if (!settings.omitST) {
    const st = selected(revision, 'GoodST');
    expect(st.data.stContent).toEqual([{ number: 0, text: 'Output := 2;' }, { number: 1, text: '' }]);
    expect(revision.resolveSource({ resourceId: st.id, field: 'stContent.0.text' })[0]).toMatchObject({ filePath: sidecar, kind: 'structured-text', line: 1 });
  }
}

describe('eager full-project file availability', () => {
  it.each([17, 33, 34, 35])('retains complete healthy context and exact originals for software v%i', async major => {
    const { source, originals } = fixture(healthy(major));
    const revision = await openExplodedPreview(source);
    expectHealthy(revision);
    expect(revision.parseResult.context?.rll?.softwareRevision).toBe(`${major}.01`);
    expect(availability(revision, rllPath).state).toBe('available');
    expect(availability(revision, stPath).state).toBe('available');
    expect(availability(revision, sidecar).state).toBe('available');
    expect(availability(revision, fbdPath).state).toBe('available');
    for (const [path, bytes] of Object.entries(originals)) expect(revision.readRaw(path)).toEqual(bytes);
  });

  it.each([
    { name: 'malformed routine XML', value: '<Routine Name="Broken" Type="RLL"><RLLContent>', code: 'INVALID_XML' },
    { name: 'invalid UTF-8 routine XML', value: new Uint8Array([0xff, 0xfe, 0xff]), code: 'INVALID_PREVIEW_XML_ENCODING' },
    { name: 'native-invalid XML attribute', value: '<Routine Name="Broken" Type="RLL" Unknown="<"/>', code: 'INVALID_XML' },
    { name: 'unsupported FBD edit variants', value: '<Routine Name="Broken" Type="FBD"><FBDContent OnlineEditType="Original"/><FBDContent OnlineEditType="PendingEdits"/></Routine>', code: 'UNSUPPORTED_FBD_ONLINE_EDIT' },
  ])('isolates $name while preserving healthy RLL/ST/FBD and source ownership', async test => {
    const input = fixture({ ...healthy(), [brokenPath]: test.value });
    const revision = await openExplodedPreview(input.source);
    expectHealthy(revision);
    expect(revision.parseResult.status).toBe('partial');
    expect(availability(revision, brokenPath)).toMatchObject({ state: 'unavailable', diagnostics: expect.arrayContaining([expect.objectContaining({ code: test.code, path: brokenPath })]) });
    expect(resources(revision).some(resource => resource.kind === 'routine' && resource.data.name === 'Broken')).toBe(false);
    expect(revision.readRaw(brokenPath)).toEqual(input.originals[brokenPath]);
  });

  it('retains healthy files when one declared XML entry cannot be read', async () => {
    const input = fixture({ ...healthy(), [brokenPath]: routine('Broken') }, { unreadable: [brokenPath] });
    const revision = await openExplodedPreview(input.source);
    expectHealthy(revision);
    expect(revision.parseResult.status).toBe('partial');
    expect(availability(revision, brokenPath).state).toBe('unavailable');
    expect(revision.entries.find(entry => entry.path === brokenPath)?.state).toBe('unreadable');
    expect(revision.readRaw(brokenPath)).toBeUndefined();
    expect(resources(revision).some(resource => resource.kind === 'routine' && resource.data.name === 'Broken')).toBe(false);
  });

  it.each(['missing', 'unreadable'] as const)('keeps a %s ST sidecar and its affected routine unknown without erasing healthy routines', async state => {
    const input = fixture(healthy(), { [state]: [sidecar] });
    const revision = await openExplodedPreview(input.source);
    expectHealthy(revision, { omitST: true });
    expect(revision.parseResult.status).toBe('partial');
    expect(availability(revision, sidecar).state).toBe('unavailable');
    expect(availability(revision, stPath).state).toBe('unavailable');
    expect(resources(revision).some(resource => resource.kind === 'routine' && resource.data.name === 'GoodST')).toBe(false);
    expect(revision.readRaw(stPath)).toEqual(input.originals[stPath]);
    expect(revision.readRaw(sidecar)).toBeUndefined();
  });

  it('treats a captured zero-byte ST sidecar as present-empty rather than missing', async () => {
    const revision = await openExplodedPreview(fixture({ ...healthy(), [sidecar]: '' }).source);
    const st = selected(revision, 'GoodST');
    expect(st.data.stContent).toEqual([{ number: 0, text: '' }]);
    expect(availability(revision, stPath).state).toBe('available');
    expect(availability(revision, sidecar).state).toBe('available');
    expect(revision.readRaw(sidecar)).toEqual(new Uint8Array());
    expect(revision.entries.find(entry => entry.path === sidecar)).toMatchObject({ state: 'captured', capturedSizeBytes: 0 });
  });

  it('limits a malformed program descriptor to its owned files', async () => {
    const badDirectory = `${root}/Programs/Bad`;
    const badDescriptor = `${badDirectory}/Bad.xml`;
    const child = `${badDirectory}/Routines/Owned.xml`;
    const input = fixture({ ...healthy(), [badDescriptor]: '<Program Name="Bad"><Routines>', [child]: routine('Owned') });
    const revision = await openExplodedPreview(input.source);
    expectHealthy(revision);
    expect(revision.parseResult.status).toBe('partial');
    expect(availability(revision, badDescriptor).state).toBe('unavailable');
    expect(availability(revision, child).state).toBe('unavailable');
    expect(availability(revision, rllPath).state).toBe('available');
    expect(resources(revision).some(resource => resource.kind === 'program' && resource.data.name === 'Bad')).toBe(false);
    expect(revision.readRaw(child)).toEqual(input.originals[child]);
  });

  it('isolates an owner descriptor containing unsupported inline FBD variants from other physical owners', async () => {
    const badDirectory = `${root}/Programs/InlineBad`;
    const badDescriptor = `${badDirectory}/InlineBad.xml`;
    const child = `${badDirectory}/Routines/Owned.xml`;
    const input = fixture({ ...healthy(),
      [badDescriptor]: '<Program Name="InlineBad"><Routines><Routine Name="Edits" Type="FBD"><FBDContent OnlineEditType="Original"/><FBDContent OnlineEditType="PendingEdits"/></Routine></Routines></Program>',
      [child]: routine('Owned'),
    });
    const revision = await openExplodedPreview(input.source);
    expectHealthy(revision);
    expect(availability(revision, badDescriptor)).toMatchObject({ state: 'unavailable', diagnostics: expect.arrayContaining([expect.objectContaining({ code: 'UNSUPPORTED_FBD_ONLINE_EDIT' })]) });
    expect(availability(revision, child).state).toBe('unavailable');
    expect(resources(revision).some(resource => resource.kind === 'program' && resource.data.name === 'InlineBad')).toBe(false);
    expect(revision.readRaw(badDescriptor)).toEqual(input.originals[badDescriptor]);
  });

  it('marks dependent interpretation unavailable when the controller skeleton is corrupt', async () => {
    const input = fixture({ ...healthy(), [skeleton]: '<RSLogix5000Content><Controller' });
    const revision = await openExplodedPreview(input.source);
    expect(revision.parseResult.success).toBe(false);
    expect(revision.parseResult.data).toBeUndefined();
    for (const path of [skeleton, descriptor, rllPath, stPath, sidecar, fbdPath]) expect(availability(revision, path).state).toBe('unavailable');
    expect(revision.ownersOf(rllPath)).toEqual([]);
    expect(revision.readRaw(rllPath)).toEqual(input.originals[rllPath]);
  });

  it('preserves protected and unsupported SFC source beside healthy content with explicit partial availability', async () => {
    const protectedPath = `${ownerDirectory}/Routines/Protected.xml`;
    const sfcPath = `${ownerDirectory}/Routines/Sequence.xml`;
    const input = fixture({ ...healthy(), [protectedPath]: '<EncodedData Name="Hidden" EncodedType="Routine" EncryptionConfig="7">opaque&amp;\r\n</EncodedData>',
      [sfcPath]: '<Routine Name="Sequence" Type="SFC"><SFCContent><Step ID="0" Name="Start"/></SFCContent></Routine>' });
    const revision = await openExplodedPreview(input.source);
    expectHealthy(revision);
    expect(revision.parseResult.status).toBe('partial');
    expect(availability(revision, protectedPath).state).toBe('partial');
    expect(availability(revision, sfcPath).state).toBe('partial');
    expect(selected(revision, 'Sequence').data.rawSource?.text).toContain('<SFCContent>');
    expect(revision.parseResult.data!.encodedData.some(entry => entry.attributes.Name === 'Hidden' && entry.payload === 'opaque&amp;\r\n')).toBe(true);
    expect(revision.readRaw(protectedPath)).toEqual(input.originals[protectedPath]);
    expect(revision.readRaw(sfcPath)).toEqual(input.originals[sfcPath]);
  });

  it('keeps supported Pretty and notices for missing AOI and UDT definitions without invented details', async () => {
    const tagPath = `${root}/Tags/Recipe.xml`;
    const input = fixture({ ...healthy(), [tagPath]: '<Tag Name="Recipe" TagType="Base" DataType="UnavailableUDT"/>',
      [fbdPath]: fbd('<AddOnInstruction ID="2" X="40" Y="40" Name="UnavailableAOI" Operand="Instance" VisiblePins="In Out"/>') });
    const revision = await openExplodedPreview(input.source);
    expectHealthy(revision);
    const body = selected(revision, 'GoodFBD').data.fbd!;
    expect(body.diagnostics).toContainEqual(expect.objectContaining({ code: 'FBD_UNKNOWN_AOI' }));
    expect(body.sheets[0].elements.find(element => element.id === '2')).toMatchObject({ kind: 'placeholder', ports: [] });
    const controller = resources(revision).find(resource => resource.kind === 'controller');
    expect(controller?.kind).toBe('controller');
    if (controller?.kind !== 'controller') throw new Error('Missing controller');
    expect(controller.data.dataTypeCatalog?.find(type => type.name === 'UnavailableUDT')).toMatchObject({ resolution: 'Unresolved', members: [] });
    expect(availability(revision, fbdPath)).toMatchObject({ state: 'partial', diagnostics: expect.arrayContaining([expect.objectContaining({ message: expect.stringContaining('UnavailableAOI') })]) });
    expect(availability(revision, tagPath)).toMatchObject({ state: 'partial', diagnostics: expect.arrayContaining([expect.objectContaining({ message: expect.stringContaining('UnavailableUDT') })]) });
  });


  it('maps unsupported tag encoding warnings back to the affected physical file', async () => {
    const path = `${root}/Tags/Unsupported.xml`;
    const input = fixture({ ...healthy(), [path]: '<Tag Name="Unsupported" TagType="Base" DataType="DINT"><Data Format="Mystery">opaque</Data></Tag>' });
    const revision = await openExplodedPreview(input.source);
    expectHealthy(revision);
    expect(revision.parseResult.status).toBe('partial');
    expect(availability(revision, path)).toMatchObject({ state: 'partial', diagnostics: expect.arrayContaining([
      expect.objectContaining({ code: 'UNSUPPORTED_L5X_TAG_ENCODING', path }),
    ]) });
    expect(availability(revision, rllPath).state).toBe('available');
    expect(revision.readRaw(path)).toEqual(input.originals[path]);
  });

  it('marks an incompletely parsed rung partial while retaining supported neighboring routines', async () => {
    const input = fixture({ ...healthy(), [brokenPath]: routine('Broken', 'XIC(;') });
    const revision = await openExplodedPreview(input.source);
    expectHealthy(revision);
    expect(revision.parseResult.status).toBe('partial');
    expect(availability(revision, brokenPath)).toMatchObject({ state: 'partial', diagnostics: expect.any(Array) });
    expect(availability(revision, brokenPath).diagnostics.length).toBeGreaterThan(0);
    expect(revision.readRaw(brokenPath)).toEqual(input.originals[brokenPath]);
  });


  it('enforces the original deadline during availability projection and retains captured originals', async () => {
    const path = `${root}/Tags/Unsupported.xml`;
    const input = fixture({ ...healthy(), [path]: '<Tag Name="Unsupported" TagType="Base" DataType="DINT"><Data Format="Mystery">opaque</Data></Tag>' });
    let now = 0;
    const clock = vi.spyOn(performance, 'now').mockImplementation(() => now);
    const create = sourceLookup.createPreviewSourceLookup;
    const projection = vi.spyOn(sourceLookup, 'createPreviewSourceLookup').mockImplementation((...args) => {
      const lookup = create(...args);
      return { ...lookup, resolveSource(query) { now = 10_001; return lookup.resolveSource(query); } };
    });
    try {
      const revision = await openExplodedPreview(input.source, { timeoutMs: 10_000 });
      expect(revision.parseResult.success).toBe(false);
      expect(revision.diagnostics).toContainEqual(expect.objectContaining({ code: 'PARSE_TIMEOUT' }));
      expect(revision.parseResult.parseTimeMs).toBe(10_001);
      expect(revision.availability.every(file => file.state === 'unavailable')).toBe(true);
      expect(revision.ownersOf(rllPath)).toEqual([]);
      for (const [path, bytes] of Object.entries(input.originals)) expect(revision.readRaw(path)).toEqual(bytes);
    } finally { projection.mockRestore(); clock.mockRestore(); }
  });


  it.each(['RLL', 'ST', 'FBD'])('marks an omitted %s body partial instead of certifying an empty routine', async type => {
    const input = fixture({ ...healthy(), [brokenPath]: `<Routine Name="Broken" Type="${type}"/>` });
    const revision = await openExplodedPreview(input.source);
    expectHealthy(revision);
    expect(availability(revision, brokenPath)).toMatchObject({ state: 'partial', diagnostics: expect.arrayContaining([
      expect.objectContaining({ code: 'PREVIEW_ROUTINE_BODY_UNAVAILABLE', path: brokenPath }),
    ]) });
    expect(revision.readRaw(brokenPath)).toEqual(input.originals[brokenPath]);
  });

  it.each(['RLL', 'ST'])('retains an explicitly empty %s body as available without requiring an unlisted sidecar', async type => {
    const input = fixture({ ...healthy(), [brokenPath]: `<Routine Name="Broken" Type="${type}"><${type}Content/></Routine>` });
    const revision = await openExplodedPreview(input.source);
    expectHealthy(revision);
    expect(availability(revision, brokenPath)).toMatchObject({ state: 'available', diagnostics: [] });
    expect(revision.readRaw(brokenPath)).toEqual(input.originals[brokenPath]);
  });

  it('does not turn an uninterpretable counterpart into a proven routine removal', async () => {
    const previous = await openExplodedPreview(fixture({ ...healthy(), [brokenPath]: routine('Broken', 'OTE(Output);') }).source);
    const current = await openExplodedPreview(fixture({ ...healthy(), [brokenPath]: '<Routine Name="Broken" Type="RLL"><RLLContent>' }).source);
    expectHealthy(current);
    const comparison = compareExplodedPreviews(previous, current, [{ path: brokenPath, status: 'modified' }]).subjects[0];
    expect(comparison.typed).toBeUndefined();
    expect(comparison.coverage.typed).toBe('unavailable');
    expect(comparison.file).toEqual({ path: brokenPath, status: 'modified' });
    expect(comparison.routines).toEqual([]);
  });

  it.each(['invalid manifest', 'hash mismatch', 'unsafe path', 'resource limit', 'unsafe XML entity'] as const)('preserves whole-project rejection for %s', async kind => {
    const files = healthy();
    if (kind === 'unsafe path') files['../outside.xml'] = '<Outside/>';
    if (kind === 'unsafe XML entity') files[brokenPath] = '<!DOCTYPE Routine [<!ENTITY injected "unsafe">]><Routine Name="Broken" Type="RLL"><RLLContent/></Routine>';
    const input = fixture(files, kind === 'hash mismatch' ? { corrupt: rllPath } : {});
    if (kind === 'invalid manifest') input.bytes['manifest.json'] = encode('{');
    const revision = await openExplodedPreview(input.source, kind === 'resource limit' ? { resourceLimits: { maxXmlNodes: 1 } } : undefined);
    expect(revision.parseResult.success).toBe(false);
    expect(revision.parseResult.data).toBeUndefined();
    expect(revision.diagnostics.length).toBeGreaterThan(0);
    if (kind !== 'resource limit' && kind !== 'unsafe XML entity') expect(revision.integrity.status).toBe('invalid');
    expect(revision.ownersOf(rllPath)).toEqual([]);
    expect(availability(revision, rllPath).state).toBe('unavailable');
  });

  it('retains immutable copies of readable originals after a neighboring file fails', async () => {
    const input = fixture({ ...healthy(), [brokenPath]: '<Routine>' });
    const expected = new Uint8Array(input.originals[rllPath]);
    const revision = await openExplodedPreview(input.source);
    expectHealthy(revision);
    input.bytes[rllPath].fill(0);
    revision.readRaw(rllPath)!.fill(0);
    expect(revision.readRaw(rllPath)).toEqual(expected);
    expect(selected(revision, 'GoodRLL').data.rungs[0].raw).toBe('XIC(Input)OTE(Output);');
  });
});
