import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { openExplodedPreview, parseDocumentString, type PlcResource } from '../../src';
import files from '../fixtures/exploded-preview/sfc-source/source-files.json';

const root = 'RSLogix5000Content', optionsPath = `${root}/export-options.yaml`;
const encode = (text: string) => new TextEncoder().encode(text);
const hash = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
const protectedPath = `${root}/AddOnInstructionDefinitions/Protected/Protected.xml`;
function source(reverse = false) {
  const bytes = Object.fromEntries(Object.entries(files).map(([path, text]) => [path, encode(text)]));
  bytes['manifest.json'] = encode(JSON.stringify({ schemaVersion: 2, fixture: { testGenerated: true },
    source: { path: 'Authored.ACD', sizeBytes: 0, sha256: hash(new Uint8Array()) },
    generator: { helperVersion: 'test', vendorRevision: '923a9675a53637515c8a5088ff7eed41a9b3eb82', formatVersion: 2,
      configurationSha256: hash(bytes[optionsPath]) },
    files: Object.entries(bytes).map(([path, data]) => ({ path, sizeBytes: data.byteLength, sha256: hash(data) })) }));
  const entries = Object.entries(bytes).map(([path, data]) => ({ path, sizeBytes: data.byteLength }));
  return { entries: reverse ? entries.reverse() : entries, readBytes: async (path: string) => bytes[path] };
}
const expected = [
  { kind: 'program', owner: 'ControllerInline', name: 'Sequence', file: `${root}/${root}.xml`, path: '/RSLogix5000Content/Controller[1]/Programs[1]/Program[1]/Routines[1]/Routine[1]', marker: 'controller-inline' },
  { kind: 'program', owner: 'First', name: 'Inline', file: `${root}/Programs/A/A.xml`, path: '/Program/Routines[1]/Routine[1]', marker: 'program-inline' },
  { kind: 'program', owner: 'First', name: 'Sequence', file: `${root}/Programs/A/Routines/Sequence.xml`, path: '/Routine', marker: 'program-detached' },
  { kind: 'program', owner: 'Second', name: 'Sequence', file: `${root}/Programs/B/B.xml`, path: '/Program/Routines[1]/Routine[1]', marker: 'other-program' },
  { kind: 'aoi', owner: 'Third', name: 'Sequence', file: `${root}/AddOnInstructionDefinitions/C/C.xml`, path: '/AddOnInstructionDefinition/Routines[1]/Routine[1]', marker: 'aoi-inline' },
  { kind: 'aoi', owner: 'Third', name: 'Empty', file: `${root}/AddOnInstructionDefinitions/C/Routines/Empty.xml`, path: '/Routine' },
];
function element(text: string) {
  const start = text.indexOf('<Routine ');
  const end = text.includes('</Routine>') ? text.lastIndexOf('</Routine>') + '</Routine>'.length : text.indexOf('/>', start) + 2;
  return { format: 'xml' as const, text: text.slice(start, end), startOffset: start, endOffset: end };
}
function owned(resources: PlcResource[], row: typeof expected[number]) {
  const owner = resources.find(resource => resource.kind === row.kind && resource.data.name === row.owner)!;
  expect(owner).toBeDefined();
  const routine = resources.find((resource): resource is Extract<PlcResource, { kind: 'routine' }> =>
    resource.kind === 'routine' && resource.ownerId === owner.id && resource.data.name === row.name)!;
  expect(routine).toBeDefined();
  return routine;
}

describe('physical SFC and protected XML sources after assembly', () => {
  it.each(expected)('keeps $owner/$name offsets and source path in $file', async row => {
    const revision = await openExplodedPreview(source());
    expect(revision.diagnostics).toEqual([]);
    expect(revision.parseResult.success).toBe(true);
    expect(revision.parseResult.status).toBe('partial');
    const routine = owned(revision.parseResult.data!.resources, row);
    const text = files[row.file as keyof typeof files], raw = element(text);
    expect(routine.data.rawSource).toEqual({ ...raw, sourcePath: row.path });
    expect(text.slice(routine.data.rawSource!.startOffset, routine.data.rawSource!.endOffset)).toBe(raw.text);
    expect(encode(text.slice(0, raw.startOffset)).byteLength).toBeGreaterThan(raw.startOffset);
    if (row.marker) {
      expect(raw.text).toContain('\r\n');
      expect(raw.text).toContain(`${row.marker}: fake </Routine>`);
      expect(raw.text).toContain(`${row.marker}: literal </Routine> and <Step />`);
      expect(raw.text).toContain('<?view text="</Routine> >"?>');
    }
    expect(revision.resolveSource(routine.id)[0]).toMatchObject({ filePath: row.file, sourcePath: row.path, resourceId: routine.id });
    expect(revision.ownersOf(row.file).some(resource => resource.id === routine.id)).toBe(true);
    expect(revision.readRaw(row.file)).toEqual(encode(text));
  });

  it('keeps same-named routines distinct and all physical sources invariant under reversed enumeration', async () => {
    const first = await openExplodedPreview(source()), reversed = await openExplodedPreview(source(true));
    expect(first.diagnostics).toEqual([]);
    expect(reversed.parseResult.data).toEqual(first.parseResult.data);
    expect(reversed.parseResult.warnings).toEqual(first.parseResult.warnings);
    for (const row of expected) {
      const routine = owned(first.parseResult.data!.resources, row), other = owned(reversed.parseResult.data!.resources, row);
      expect(routine.data.rawSource).toEqual({ ...element(files[row.file as keyof typeof files]), sourcePath: row.path });
      expect(reversed.resolveSource(other.id)).toEqual(first.resolveSource(routine.id));
    }
  });

  it('retains protected mixed CRLF payload, location, owning controller and exact original bytes', async () => {
    const revision = await openExplodedPreview(source());
    expect(revision.diagnostics).toEqual([]);
    const document = revision.parseResult.data!, payload = document.encodedData[0];
    expect(payload).toEqual({
      sourcePath: '/RSLogix5000Content/Controller[1]/AddOnInstructionDefinitions[1]/EncodedData[1]',
      containerPath: '/RSLogix5000Content/Controller[1]/AddOnInstructionDefinitions[1]',
      attributes: { Name: 'Protected', EncodedType: 'AddOnInstructionDefinition', EncryptionConfig: '7' },
      payload: '\r\nopaque&amp;\r\nprotected é🦓\r\nraw &amp;\r\ntail\r\n',
      capabilities: { inspectPayload: true, decodedView: false, semanticQuery: false },
    });
    expect(document.resources.some(resource => resource.kind === 'aoi' && resource.data.name === 'Protected')).toBe(false);
    const origin = revision.resolveSource(payload.sourcePath)[0];
    expect(origin).toMatchObject({ filePath: protectedPath, sourcePath: '/EncodedData', resourceId: '/RSLogix5000Content/Controller[1]' });
    expect(revision.ownersOf(protectedPath).map(resource => resource.id)).toContain(origin.resourceId);
    expect(document.fragments).toContainEqual(expect.objectContaining({ path: payload.sourcePath, reason: 'protected' }));
    expect(revision.readRaw(protectedPath)).toEqual(encode(files[protectedPath]));
  });

  it('preserves equivalent single-file source offsets and opaque payload independently of preview paths', () => {
    const bodies = expected.map(row => element(files[row.file as keyof typeof files]).text).join('\r\n');
    const protectedXml = files[protectedPath].slice(files[protectedPath].indexOf('<EncodedData'));
    const text = '\uFEFF<?xml version="1.0"?>\r\n<!-- Full input é🦓 -->\r\n<RSLogix5000Content TargetType="Controller" TargetName="Single" SoftwareRevision="34.01"><Controller Name="Single"><AddOnInstructionDefinitions>' + protectedXml + '</AddOnInstructionDefinitions><Programs><Program Name="All"><Routines>' + bodies + '</Routines></Program></Programs></Controller></RSLogix5000Content>';
    const result = parseDocumentString(text, 'l5x');
    expect(result.success).toBe(true);
    expect(result.status).toBe('partial');
    const routines = result.data!.resources.filter((resource): resource is Extract<PlcResource, { kind: 'routine' }> => resource.kind === 'routine');
    expect(routines).toHaveLength(expected.length);
    for (const [index, routine] of routines.entries()) {
      const xml = element(files[expected[index].file as keyof typeof files]).text, start = text.indexOf(xml);
      expect(routine.data.rawSource).toEqual({ format: 'xml', text: xml, startOffset: start, endOffset: start + xml.length,
        sourcePath: `/RSLogix5000Content/Controller[1]/Programs[1]/Program[1]/Routines[1]/Routine[${index + 1}]` });
    }
    expect(result.data!.encodedData[0].payload).toBe('\r\nopaque&amp;\r\nprotected é🦓\r\nraw &amp;\r\ntail\r\n');
  });
});
