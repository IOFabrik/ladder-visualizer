import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { openExplodedPreview, parseDocumentString, type ParseResult, type PlcDocument } from '../../src';
import cases from '../fixtures/exploded-preview/structured-text/cases.json';
import nativeResults from '../fixtures/exploded-preview/structured-text/native-results.json';

const fixture = new URL('../fixtures/exploded-preview/structured-text/', import.meta.url);
const encode = (value: string) => new TextEncoder().encode(value);
const hash = (value: Uint8Array) => createHash('sha256').update(value).digest('hex');
function source(files: Record<string, string>, reverse = false, missing?: string) {
  const bytes = Object.fromEntries(Object.entries(files).map(([path, text]) => [path, encode(text)]));
  bytes['manifest.json'] = encode(JSON.stringify({ schemaVersion: 2, fixture: { testGenerated: true },
    source: { path: 'Authored.ACD', sizeBytes: 0, sha256: hash(new Uint8Array()) },
    generator: { helperVersion: 'test', vendorRevision: '923a9675a53637515c8a5088ff7eed41a9b3eb82', formatVersion: 2,
      configurationSha256: hash(bytes['RSLogix5000Content/export-options.yaml']) },
    files: Object.entries(bytes).map(([path, value]) => ({ path, sizeBytes: value.byteLength, sha256: hash(value) })) }));
  const entries = Object.entries(bytes).filter(([path]) => path !== missing).map(([path, value]) => ({ path, sizeBytes: value.byteLength }));
  return { entries: reverse ? entries.reverse() : entries, readBytes: async (path: string) => bytes[path] };
}
const base = () => ({ ...cases.find(row => row.id === 'zero-byte-program')!.files }) as Record<string, string>;
const routine = 'RSLogix5000Content/Programs/P/Routines/Logic.xml';
const sidecar = 'RSLogix5000Content/Programs/P/Routines/Logic.st';
const healthyRoutine = routine.replace('Logic.xml', 'Healthy.xml');
const healthyXml = '<Routine Name="Healthy" Type="RLL"><RLLContent><Rung Type="N"><Text><![CDATA[XIC(Ready)OTE(Output);]]></Text></Rung></RLLContent></Routine>';
function expectHealthyContext(revision: Awaited<ReturnType<typeof openExplodedPreview>>) {
  expect(revision.parseResult.success).toBe(true);
  expect(revision.parseResult.status).toBe('partial');
  const resources = revision.parseResult.data!.resources;
  const owner = resources.find(resource => resource.kind === 'program' && resource.data.name === 'P');
  expect(owner).toBeDefined();
  const healthy = resources.find(resource => resource.kind === 'routine' && resource.data.name === 'Healthy');
  expect(healthy?.kind).toBe('routine');
  if (healthy?.kind !== 'routine') throw new Error('Missing healthy routine');
  expect(healthy.ownerId).toBe(owner!.id);
  expect(healthy.data.rungs[0]).toMatchObject({ number: 0, raw: 'XIC(Ready)OTE(Output);' });
  expect(revision.resolveSource(healthy.id)[0]).toMatchObject({ filePath: healthyRoutine, sourcePath: '/Routine' });
  expect(revision.availability.find(entry => entry.path === healthyRoutine)?.state).toBe('available');
  expect(resources.some(resource => resource.kind === 'routine' && resource.data.name === 'Logic')).toBe(false);
}
function comparable(result: ParseResult<PlcDocument>) {
  const { sourceElements: _physicalHeaders, ...data } = result.data!;
  return { data, success: result.success, status: result.status, warnings: result.warnings };
}

describe('owner-scoped exploded structured-text restoration', () => {
  it.each(cases)('matches exact native logical bodies and coverage for $id', async test => {
    const revision = await openExplodedPreview(source(test.files));
    expect(revision.integrity.status).toBe('valid');
    expect(revision.diagnostics).toEqual([]);
    expect(revision.parseResult.success).toBe(true);
    const nativeBytes = readFileSync(new URL(`oracles/${test.id}.L5X`, fixture));
    expect(hash(nativeBytes)).toBe(nativeResults.find(row => row.id === test.id)!.sha256);
    expect(comparable(revision.parseResult)).toEqual(comparable(parseDocumentString(nativeBytes.toString('utf8'), 'l5x')));
    const shuffled = await openExplodedPreview(source(test.files, true));
    expect(comparable(shuffled.parseResult)).toEqual(comparable(revision.parseResult));
    for (const [path, text] of Object.entries(test.files)) expect(revision.readRaw(path)).toEqual(encode(text));
  });

  it('maps each flattened typed line to its actual owner, sidecar, edit variant and one-based physical line', async () => {
    const test = cases.find(row => row.id === 'owner-variants')!;
    const revision = await openExplodedPreview(source(test.files));
    expect(revision.diagnostics).toEqual([]);
    for (const name of ['P', 'A']) {
      const owner = revision.parseResult.data!.resources.find(row => (row.kind === 'program' || row.kind === 'aoi') && row.data.name === name)!;
      const selected = revision.parseResult.data!.resources.find(row => row.kind === 'routine' && row.ownerId === owner.id)!;
      if (selected.kind !== 'routine') throw new Error('Missing Logic routine');
      const lines = selected.data.stContent!;
      expect(lines.length).toBe(name === 'P' ? 8 : 2);
      for (let index = 0; index < lines.length; index++) {
        const variant = name === 'P' ? index < 4 ? 'Original' : 'PendingEdits' : undefined;
        const physicalLine = name === 'P' ? index % 4 + 1 : index + 1;
        const path = `RSLogix5000Content/${name === 'P' ? 'Programs/P' : 'AddOnInstructionDefinitions/A'}/Routines/Logic${variant ? `.${variant}` : ''}.st`;
        const text = revision.resolveSource({ resourceId: selected.id, field: `stContent.${index}.text` });
        expect(text).toEqual([expect.objectContaining({ kind: 'structured-text', filePath: path, sourcePath: `#L${physicalLine}`,
          line: physicalLine, derived: false, ...(variant !== undefined ? { onlineEditType: variant } : {}) })]);
        if (variant === undefined) expect(text[0]).not.toHaveProperty('onlineEditType');
        expect(Object.isFrozen(text[0])).toBe(true);
        expect(revision.resolveSource({ resourceId: selected.id, field: `stContent.${index}.number` })[0]).toMatchObject({ filePath: path, line: physicalLine, derived: true });
        expect(revision.resolveSource(text[0].logicalPath)[0]).toEqual(expect.objectContaining({ filePath: path, line: physicalLine }));
        expect(revision.ownersOf(path).some(resource => resource.id === selected.id)).toBe(true);
      }
      expect(revision.resolveSource(selected.id)[0].filePath).toMatch(/\.xml$/);
    }
    const headers = revision.parseResult.data!.sourceElements!.filter(header => header.name === 'STContent' && header.attributes.Marker);
    expect(headers).toHaveLength(3);
    for (const header of headers) expect(revision.resolveSource(`${header.sourcePath}/@Marker`)[0].filePath).toMatch(/\.xml$/);
  });

  it('keeps an absent edit variant distinct from a present-empty variant in physical line origins', async () => {
    const test = cases.find(row => row.id === 'present-empty-variant')!;
    const revision = await openExplodedPreview(source(test.files));
    expect(revision.diagnostics).toEqual([]);
    const selected = revision.parseResult.data!.resources.find(row => row.kind === 'routine')!;
    const locations = [0, 1].map(index => revision.resolveSource({ resourceId: selected.id, field: `stContent.${index}.text` })[0]);
    expect(locations.map(location => location.filePath.split('/').pop())).toEqual(['Logic.st', 'Logic..st']);
    expect(locations[0]).not.toHaveProperty('onlineEditType');
    expect(locations[1]).toHaveProperty('onlineEditType', '');
  });

  it('restores zero bytes to one empty typed line and maps its empty text through CDATA', async () => {
    const revision = await openExplodedPreview(source(base()));
    expect(revision.diagnostics).toEqual([]);
    const selected = revision.parseResult.data!.resources.find(row => row.kind === 'routine')!;
    expect(selected.data).toMatchObject({ stContent: [{ number: 0, text: '' }] });
    expect(revision.resolveSource({ resourceId: selected.id, field: 'stContent.0.text' })[0]).toMatchObject({ filePath: sidecar, line: 1 });
  });

  it('keeps a retained namespace-qualified Line in XML and maps only the appended Line to its sidecar', async () => {
    const test = cases.find(row => row.id === 'namespaced-line-preservation')!;
    const revision = await openExplodedPreview(source(test.files));
    expect(revision.diagnostics).toEqual([]);
    const selected = revision.parseResult.data!.resources.find(row => row.kind === 'routine')!;
    expect(selected.data).toMatchObject({ stContent: [{ number: 7, text: 'vendor line' }, { number: 0, text: 'Count := 9;' }] });
    expect(revision.resolveSource({ resourceId: selected.id, field: 'stContent.0.text' })[0].filePath).toBe(routine);
    expect(revision.resolveSource({ resourceId: selected.id, field: 'stContent.1.text' })[0]).toMatchObject({ kind: 'structured-text', filePath: sidecar, line: 1 });
  });

  it('does not invent an absent OnlineEditType source when a base edit body is generated', async () => {
    const test = cases.find(row => row.id === 'missing-body-placeholder')!;
    const revision = await openExplodedPreview(source(test.files));
    const header = revision.parseResult.data!.sourceElements!.find(row => row.name === 'STContent')!;
    expect(header.attributes).not.toHaveProperty('OnlineEditType');
    expect(revision.resolveSource(`${header.sourcePath}/@OnlineEditType`)).toEqual([]);
    expect(revision.resolveSource(`${header.sourcePath}/@Name`)).toEqual([]);
    expect(revision.resolveSource(`${header.sourcePath}/@Type`)).toEqual([]);
  });

  it('keeps a listed missing sidecar unavailable while retaining healthy structured context', async () => {
    const files = { ...base(), [healthyRoutine]: healthyXml };
    const revision = await openExplodedPreview(source(files, false, sidecar));
    expect(revision.integrity.status).toBe('invalid');
    expectHealthyContext(revision);
    expect(revision.availability.find(entry => entry.path === sidecar)?.state).toBe('unavailable');
    expect(revision.availability.find(entry => entry.path === routine)?.state).toBe('unavailable');
    expect(revision.diagnostics).toContainEqual(expect.objectContaining({ code: 'MISSING_PREVIEW_ENTRY', path: sidecar }));
    expect(revision.readRaw(routine)).toEqual(encode(base()[routine]));
  });

  it.each([
    { label: 'missing descriptor', edit: (files: Record<string, string>) => { delete files[routine]; }, code: 'MISSING_PREVIEW_ST_ROUTINE' },
    { label: 'same semantic routine twice', edit: (files: Record<string, string>) => { files[routine.replace('Logic.xml', 'Other.xml')] = files[routine]; }, code: 'AMBIGUOUS_PREVIEW_ST_ROUTINE' },
    { label: 'same edit variant twice', edit: (files: Record<string, string>) => { files[routine] = files[routine].replace('<STContent Marker="empty"/>', '<STContent/><STContent/>'); }, code: 'AMBIGUOUS_PREVIEW_ST_BODY' },
    { label: 'conflicting existing Line', edit: (files: Record<string, string>) => { files[routine] = files[routine].replace('<STContent Marker="empty"/>', '<STContent><Line Number="0"><![CDATA[old]]></Line></STContent>'); }, code: 'CONFLICTING_PREVIEW_ST_LINES' },
    { label: 'two filename encodings of one variant', edit: (files: Record<string, string>) => { delete files[sidecar]; files[sidecar.replace('.st', '.Pending.st')] = 'first'; files[sidecar.replace('.st', '.Pending.extra.st')] = 'second'; }, code: 'AMBIGUOUS_PREVIEW_ST_SIDECAR' },
    { label: 'invalid XML text character', edit: (files: Record<string, string>) => { files[sidecar] = '\u0000'; }, code: 'INVALID_PREVIEW_ST_TEXT' },
    { label: 'XML noncharacter', edit: (files: Record<string, string>) => { files[sidecar] = '\ufffe'; }, code: 'INVALID_PREVIEW_ST_TEXT' },
  ])('diagnoses $label without inventing a routine or losing healthy context and raw bytes', async test => {
    const files = { ...base(), [healthyRoutine]: healthyXml }; test.edit(files);
    const revision = await openExplodedPreview(source(files));
    expect(revision.integrity.status).toBe('valid');
    expectHealthyContext(revision);
    expect(revision.diagnostics).toContainEqual(expect.objectContaining({ code: test.code, path: expect.stringContaining('/Routines/') }));
    for (const [path, text] of Object.entries(files)) {
      expect(revision.readRaw(path)).toEqual(encode(text));
      if (path.includes('/Routines/') && path !== healthyRoutine) expect(revision.availability.find(entry => entry.path === path)?.state).toBe('unavailable');
    }
  });

  it('charges the aggregate regenerated-line budget across two small sidecars', async () => {
    const files = base(); files[sidecar] = 'x\n'.repeat(19);
    files[routine.replace('Logic.xml', 'Other.xml')] = '<Routine Name="Other" Type="ST"><STContent/></Routine>';
    files[sidecar.replace('Logic.st', 'Other.st')] = 'y\n'.repeat(19);
    const revision = await openExplodedPreview(source(files), { resourceLimits: { maxXmlNodes: 50 } });
    expect(revision.parseResult.success).toBe(false);
    expect(revision.diagnostics).toContainEqual(expect.objectContaining({ code: 'XML_NODE_LIMIT_EXCEEDED', path: sidecar.replace('Logic.st', 'Other.st') }));
  });

  it('preserves valid non-BMP ST text and its actual sidecar line', async () => {
    const files = base(); files[sidecar] = `Text := '😀';\n`;
    const revision = await openExplodedPreview(source(files));
    expect(revision.diagnostics).toEqual([]);
    const selected = revision.parseResult.data!.resources.find(row => row.kind === 'routine')!;
    expect(selected.data).toMatchObject({ stContent: [{ number: 0, text: `Text := '😀';` }, { number: 1, text: '' }] });
    expect(revision.resolveSource({ resourceId: selected.id, field: 'stContent.0.text' })[0]).toMatchObject({ filePath: sidecar, line: 1 });
  });

  it('rejects newline-heavy input before allocating a split array', async () => {
    const files = base(), payload = '\n'.repeat(200000); files[sidecar] = payload;
    const original = String.prototype.split;
    let payloadSplits = 0;
    const spy = vi.spyOn(String.prototype, 'split').mockImplementation(function (this: string, ...args: Parameters<typeof original>) {
      if (String(this) === payload) payloadSplits++;
      return original.apply(this, args);
    });
    try {
      const revision = await openExplodedPreview(source(files), { resourceLimits: { maxXmlNodes: 100 } });
      expect(revision.diagnostics).toContainEqual(expect.objectContaining({ code: 'XML_NODE_LIMIT_EXCEEDED', path: sidecar }));
      expect(payloadSplits).toBe(0);
    } finally { spy.mockRestore(); }
  });

  it('bounds adjacent CDATA segment work before splitting one terminator-heavy line', async () => {
    const files = base(), payload = ']]>'.repeat(20000); files[sidecar] = payload;
    const original = String.prototype.split;
    let payloadSplits = 0;
    const spy = vi.spyOn(String.prototype, 'split').mockImplementation(function (this: string, ...args: Parameters<typeof original>) {
      if (String(this) === payload) payloadSplits++;
      return original.apply(this, args);
    });
    try {
      const revision = await openExplodedPreview(source(files), { resourceLimits: { maxXmlNodes: 100 } });
      expect(revision.diagnostics).toContainEqual(expect.objectContaining({ code: 'XML_NODE_LIMIT_EXCEEDED', path: sidecar }));
      expect(payloadSplits).toBe(0);
      expect(revision.readRaw(sidecar)).toEqual(encode(payload));
    } finally { spy.mockRestore(); }
  });

  it.each([undefined, 'Original'])('retains one exact typed line origin after native CDATA splitting for variant %s', async variant => {
    const test = cases.find(row => row.id === 'xml-looking-st-text')!;
    const files: Record<string, string> = { ...test.files };
    const path = variant === undefined ? sidecar : sidecar.replace('.st', `.${variant}.st`);
    if (variant !== undefined) {
      files[path] = files[sidecar]; delete files[sidecar];
      files[routine] = files[routine].replace('<STContent ', `<STContent OnlineEditType="${variant}" `);
    }
    const revision = await openExplodedPreview(source(files));
    expect(revision.diagnostics).toEqual([]);
    const selected = revision.parseResult.data!.resources.find(row => row.kind === 'routine')!;
    expect(selected.data).toMatchObject({ stContent: [{ number: 0, text: `Result := ']]> & <Line Number="99">';` }, { number: 1, text: `Text := '&#55;';` }] });
    const locations = revision.resolveSource({ resourceId: selected.id, field: 'stContent.0.text' });
    expect(locations).toHaveLength(1);
    expect(locations[0]).toMatchObject({ kind: 'structured-text', filePath: path, sourcePath: '#L1', line: 1,
      resourceId: selected.id, field: 'stContent.0.text', derived: false, ...(variant !== undefined ? { onlineEditType: variant } : {}) });
    if (variant === undefined) expect(locations[0]).not.toHaveProperty('onlineEditType');
  });
});

describe('single-file ST text and mapping contracts', () => {
  it('joins native adjacent CDATA segments into one string without interpreting ST as markup', () => {
    const parsed = parseDocumentString(readFileSync(new URL('oracles/xml-looking-st-text.L5X', fixture), 'utf8'), 'l5x');
    const selected = parsed.data!.resources.find(row => row.kind === 'routine')!;
    expect(selected.data).toMatchObject({ stContent: [{ number: 0, text: `Result := ']]> & <Line Number="99">';` }, { number: 1, text: `Text := '&#55;';` }] });
    expect(parsed.data!.mappings).toContainEqual(expect.objectContaining({ resourceId: selected.id, field: 'stContent.0.text', sourcePath: expect.stringContaining('/#cdata') }));
  });
});
