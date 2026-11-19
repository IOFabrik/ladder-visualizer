import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import * as api from '../../src';
import { SaxesParser } from 'saxes';
import evidence from '../fixtures/exploded-preview/source-evidence/source.json';
import { openedPreviewStates } from '../../src/parsers/exploded-preview/open-exploded-preview';
import * as registration from '../../src/parsers/aoi-registration';
import * as xmlDecoder from '../../src/parsers/l5x/read-xml';

const root = 'RSLogix5000Content', skeletonPath = `${root}/${root}.xml`;
const routinePath = `${root}/Programs/MainProgram/Routines/Test_DOW.xml`;
const encode = (text: string) => new TextEncoder().encode(text);
const hash = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
const optionsPath = `${root}/export-options.yaml`;
const options = 'schema_version: 2\nserialization_format: Xml\nxml_attribute_per_line: false\nomit_export_date: true\nunsafe_skip_dependency_check: false\n';
const envelope = (body: string) => `<RSLogix5000Content TargetName="Fixture" TargetType="Controller" SoftwareRevision="34.01"><Controller Name="Fixture">${body}</Controller></RSLogix5000Content>`;
function source(files: Record<string, Uint8Array>, reverse = false) {
  const entries = Object.entries(files).map(([path, bytes]) => ({ path, sizeBytes: bytes.byteLength }));
  return { entries: reverse ? entries.reverse() : entries, readBytes: async (path: string) => files[path] };
}
function synthetic(files: Record<string, string>) {
  const bytes = Object.fromEntries(Object.entries({ [optionsPath]: options, [skeletonPath]: envelope('<Programs/>'), ...files }).map(([path, text]) => [path, encode(text)]));
  const manifest = { schemaVersion: 2, source: { path: 'Fixture.ACD', sha256: hash(new Uint8Array()), sizeBytes: 0 },
    generator: { helperVersion: 'test', vendorRevision: '923a9675a53637515c8a5088ff7eed41a9b3eb82', formatVersion: 2, configurationSha256: hash(bytes[optionsPath]) },
    files: Object.entries(bytes).map(([path, data]) => ({ path, sizeBytes: data.byteLength, sha256: hash(data) })) };
  bytes['manifest.json'] = encode(JSON.stringify(manifest));
  return bytes;
}
function paired(side: string) {
  const fixture = new URL(`../fixtures/exploded-preview/day-of-week/${side}.preview/`, import.meta.url);
  const manifestBytes = readFileSync(new URL('manifest.json', fixture));
  const manifest = JSON.parse(manifestBytes.toString());
  return { 'manifest.json': new Uint8Array(manifestBytes), ...Object.fromEntries(manifest.files.map(({ path }: { path: string }) => [path, new Uint8Array(readFileSync(new URL(path, fixture)))])) };
}
const comparable = (result: api.ParseResult<api.PlcDocument>) => ({ success: result.success, status: result.status,
  warnings: result.warnings?.map(item => item.code), data: result.data });

describe('public immutable exploded preview revision', () => {
  it('exports an asynchronous opener alongside unchanged synchronous APIs', () => {
    expect(api.openExplodedPreview).toBeTypeOf('function');
    expect(api.parseDocumentString(envelope('<Programs/>'), 'l5x')).not.toBeInstanceOf(Promise);
  });

  it.each([['previous', 'XIC'], ['current', 'XIO']])('opens %s with complete native logical parity and final controller binding', async (side, contact) => {
    const bytes = paired(side);
    const revision = await api.openExplodedPreview(source(bytes));
    expect(revision.integrity.status).toBe('valid');
    expect(revision.diagnostics).toEqual([]);
    expect(revision.layout.available).toBe(true);
    const expected = api.parseDocumentString(readFileSync(new URL(`../fixtures/exploded-preview/day-of-week/${side}.L5X`, import.meta.url), 'utf8'), 'l5x');
    expect(comparable(revision.parseResult)).toEqual(comparable(expected));
    const controller = revision.parseResult.data!.resources.find(resource => resource.kind === 'controller')!;
    if (controller.kind !== 'controller') throw new Error('Missing controller');
    expect(controller.data.tasks[0]).toMatchObject({ name: 'MainTask', scheduledProgramNames: ['MainProgram'] });
    expect(controller.data.programs[0]).toMatchObject({ name: 'MainProgram', mainRoutineName: 'Test_DOW' });
    const rungs = controller.data.programs[0].routines[0].rungs;
    expect(rungs.map(rung => rung.number)).toEqual([0, 1, 2, 3]);
    expect(rungs[1].raw).toBe(`${contact}(Test_CurrentDate)OTE(Result);`);
    expect(JSON.stringify(rungs[1].instructions)).toContain('Test_CurrentDate');
    expect(JSON.stringify(rungs[1].instructions)).toContain('controller');
    const reversed = await api.openExplodedPreview(source(bytes, true));
    expect(comparable(reversed.parseResult)).toEqual(comparable(revision.parseResult));
    expect(reversed.diagnostics).toEqual(revision.diagnostics);
    expect(revision.readRaw(routinePath)).toEqual(bytes[routinePath]);
    const state = openedPreviewStates.get(revision)!;
    const rung = '/RSLogix5000Content/Controller[1]/Programs[1]/Program[1]/Routines[1]/Routine[1]/RLLContent[1]/Rung[2]';
    expect(state.origins!.get(rung)).toMatchObject({ path: routinePath, derivedAttributes: ['Number'],
      sourceElement: { sourcePath: '/Routine/RLLContent[1]/Rung[2]' } });
    expect(state.origins!.get(rung)!.sourceElement.attributes.Number).toBeUndefined();
    expect(state.assembly!.files.get(routinePath)!.content).toBe(new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes[routinePath]));
    expect(() => state.snapshot.operation.check()).toThrow('finished');
  });

  it('distinguishes missing-file integrity from unsupported routes while retaining healthy project context', async () => {
    const missing = paired('current'); delete missing[routinePath];
    const bad = await api.openExplodedPreview(source(missing));
    expect(bad.integrity.status).toBe('invalid');
    expect(bad.parseResult.success).toBe(true);
    expect(bad.parseResult.status).toBe('partial');
    expect(bad.availability.find(entry => entry.path === routinePath)?.state).toBe('unavailable');
    expect(bad.parseResult.data!.resources.some(resource => resource.kind === 'routine')).toBe(false);
    expect(bad.parseResult.data!.resources.find(resource => resource.kind === 'program')?.data.name).toBe('MainProgram');
    expect(bad.ownersOf(skeletonPath).some(resource => resource.kind === 'controller')).toBe(true);
    expect(bad.diagnostics).toContainEqual(expect.objectContaining({ code: 'MISSING_PREVIEW_ENTRY', path: routinePath }));
    const unknown = `${root}/FutureCollection/Item.xml`;
    const good = synthetic({ [unknown]: '<Future/>' });
    const unavailable = await api.openExplodedPreview(source(good));
    expect(unavailable.integrity.status).toBe('valid');
    expect(unavailable.parseResult.success).toBe(true);
    expect(unavailable.parseResult.status).toBe('partial');
    expect(unavailable.availability.find(entry => entry.path === unknown)?.state).toBe('unavailable');
    expect(unavailable.parseResult.data!.resources.find(resource => resource.kind === 'controller')?.data.name).toBe('Fixture');
    expect(unavailable.ownersOf(unknown)).toEqual([]);
    expect(unavailable.resolveSource('/RSLogix5000Content')[0].filePath).toBe(skeletonPath);
    expect(unavailable.diagnostics).toContainEqual(expect.objectContaining({ code: 'UNSUPPORTED_PREVIEW_DIRECTORY', path: unknown }));
    expect(unavailable.readRaw(unknown)).toEqual(good[unknown]);
    expect(bad.readRaw(skeletonPath)).toEqual(missing[skeletonPath]);
  });

  it('keeps the public validation failure for a primitive empty Controller', async () => {
    const xml = '<RSLogix5000Content TargetName="Fixture" TargetType="Controller"><Controller/></RSLogix5000Content>';
    const revision = await api.openExplodedPreview(source(synthetic({ [skeletonPath]: xml })));
    const expected = api.parseDocumentString(xml, 'l5x');
    expect(revision.integrity.status).toBe('valid');
    expect(revision.parseResult.success).toBe(expected.success);
    expect(revision.parseResult.errors?.map(error => error.code)).toEqual(expected.errors?.map(error => error.code));
    expect(revision.readRaw(skeletonPath)).toEqual(encode(xml));
  });

  it.each([
    { path: `${root}/Programs/P/Routines/Logic.st`, xml: '', supported: false },
    { path: `${root}/Programs/P/Routines/Logic.xml`, xml: '<Routine Name="Logic" Type="ST"><STContent/></Routine>', supported: true },
  ])('retains an empty ST descriptor and diagnoses an orphan sidecar at $path', async test => {
    const bytes = synthetic({ [`${root}/Programs/P/P.xml`]: '<Program Name="P"><Routines/></Program>', [test.path]: test.xml });
    const revision = await api.openExplodedPreview(source(bytes));
    expect(revision.integrity.status).toBe('valid');
    expect(revision.parseResult.success).toBe(true);
    if (!test.supported) {
      expect(revision.parseResult.status).toBe('partial');
      expect(revision.availability.find(entry => entry.path === test.path)?.state).toBe('unavailable');
      expect(revision.parseResult.data!.resources.some(resource => resource.kind === 'routine')).toBe(false);
      expect(revision.diagnostics).toContainEqual(expect.objectContaining({ code: 'MISSING_PREVIEW_ST_ROUTINE', path: test.path }));
    } else {
      expect(revision.availability.find(entry => entry.path === test.path)?.state).toBe('available');
      expect(revision.diagnostics).toEqual([]);
    }
    expect(revision.parseResult.data!.resources.find(resource => resource.kind === 'program')?.data.name).toBe('P');
    expect(revision.readRaw(test.path)).toEqual(encode(test.xml));
  });

  it('opens an AOI descriptor and owned routine while retaining original raw files', async () => {
    const descriptor = `${root}/AddOnInstructionDefinitions/A/A.xml`, routine = `${root}/AddOnInstructionDefinitions/A/Routines/Logic.xml`;
    const bytes = synthetic({ [skeletonPath]: envelope('<AddOnInstructionDefinitions/><Programs/>'),
      [descriptor]: '<AddOnInstructionDefinition Name="A"><Routines/></AddOnInstructionDefinition>',
      [routine]: '<Routine Name="Logic" Type="RLL"><RLLContent/></Routine>' });
    const revision = await api.openExplodedPreview(source(bytes));
    expect(revision.integrity.status).toBe('valid');
    expect(revision.parseResult.success).toBe(true);
    expect(revision.diagnostics).toEqual([]);
    for (const path of [descriptor, routine]) {
      expect(revision.readRaw(path)).toEqual(bytes[path]);
    }
  });

  it.each([
    { label: 'unfamiliar vendor subtree', files: { [skeletonPath]: envelope('<DataLogs/><Programs/>'),
      [`${root}/DataLogs/vendor.xml`]: '<Vendor><STContent Keep="opaque"/></Vendor>' } },
    { label: 'nested routine metadata', files: { [`${root}/Programs/P/P.xml`]: '<Program Name="P"><Routines/></Program>',
      [`${root}/Programs/P/Routines/Logic.xml`]: '<Routine Name="Logic" Type="RLL"><Metadata><STContent Keep="opaque"/></Metadata><RLLContent/></Routine>' } },
    { label: 'already inline ST lines', files: { [`${root}/Programs/P/P.xml`]: '<Program Name="P"><Routines><Routine Name="Inline" Type="ST"><STContent><Line Number="0"><![CDATA[Result := 1;]]></Line></STContent></Routine></Routines></Program>' } },
  ])('preserves $label that requires no detached ST reconstruction', async test => {
    const bytes = synthetic(test.files);
    const revision = await api.openExplodedPreview(source(bytes));
    expect(revision.parseResult.success).toBe(true);
    expect(revision.diagnostics).toEqual([]);
    for (const [path, text] of Object.entries(test.files)) expect(revision.readRaw(path)).toEqual(encode(text));
    expect(JSON.stringify(revision.parseResult.data)).toContain('STContent');
  });

  it('owns captured bytes after completion and releases caller cancellation listeners', async () => {
    const bytes = paired('previous'), original = new Uint8Array(bytes[routinePath]);
    const caller = new AbortController(), remove = vi.spyOn(caller.signal, 'removeEventListener');
    const revision = await api.openExplodedPreview(source(bytes), { signal: caller.signal, timeoutMs: 60_000 });
    expect(revision.parseResult.success).toBe(true);
    expect(remove).toHaveBeenCalledWith('abort', expect.any(Function));
    bytes[routinePath].fill(0); revision.readRaw(routinePath)!.fill(0); caller.abort();
    expect(revision.readRaw(routinePath)).toEqual(original);
    expect(revision.parseResult.success).toBe(true);
  });

  it('terminates a synchronously aborted never-resolving supplier and cleans up', async () => {
    const caller = new AbortController(), remove = vi.spyOn(caller.signal, 'removeEventListener');
    const revision = await api.openExplodedPreview({ entries: [{ path: 'manifest.json', sizeBytes: 0 }], readBytes: async () => {
      caller.abort(); return new Promise<Uint8Array>(() => {});
    } }, { signal: caller.signal });
    expect(revision.parseResult.success).toBe(false);
    expect(revision.diagnostics).toContainEqual(expect.objectContaining({ code: 'PARSE_CANCELLED' }));
    expect(remove).toHaveBeenCalledWith('abort', expect.any(Function));
  });

  it('rebases every repeated occurrence and preserved opaque payload without reparsing assembled XML', async () => {
    const bytes = synthetic(evidence.files);
    const revision = await api.openExplodedPreview(source(bytes));
    const expected = api.parseDocumentString(evidence.expectedFullXml, 'l5x');
    expect(revision.parseResult.success).toBe(true);
    expect(comparable(revision.parseResult)).toEqual(comparable(expected));
    const encoded = revision.parseResult.data!.encodedData;
    expect(encoded).toHaveLength(evidence.expectedEncodedOccurrences);
    expect(encoded.find(item => item.attributes.Name === 'Protected')!.payload).toBe('raw&amp;\r\nopaque\r\ntail\r');
    expect(encoded.filter(item => item.attributes.Name === 'duplicated').map(item => item.sourcePath)).toEqual([
      '/RSLogix5000Content/Controller[1]/Modules[1]/Module[1]/EncodedData[1]',
      '/RSLogix5000Content/Controller[1]/Modules[1]/Module[3]/EncodedData[1]',
    ]);
    for (const [path, original] of Object.entries(evidence.files)) expect(revision.readRaw(path)).toEqual(encode(original));
  });

  describe('compact empty opaque wrappers', () => {
    const populated = '<EncodedData Name="Present">raw&amp;\r\n<![CDATA[opaque\r\n]]>tail\r</EncodedData>';
    const nested = '<FutureTag><EncodedData/><Metadata><EncodedData/></Metadata></FutureTag>';
    const sameFile = '<FutureTag><EncodedData/><EncodedData Name="Inner">inner&amp;\r\n</EncodedData></FutureTag>';
    const unnamed = '<Module><EncodedData/></Module>', child = '<Module Name="Child"/>';
    it.each([
      { label: 'standalone compact root', files: { [`${root}/Tags/a.xml`]: '<EncodedData/>' }, body: `<Modules/><Tags><EncodedData/>${populated}</Tags><Programs/>`, empties: 1 },
      { label: 'nested compact wrappers', files: { [`${root}/Tags/a.xml`]: nested }, body: `<Modules/><Tags>${nested}${populated}</Tags><Programs/>`, empties: 2 },
      { label: 'repeated physical module occurrence', files: { [`${root}/Modules/a.xml`]: child, [`${root}/Modules/z.xml`]: unnamed }, body: `<Modules>${unnamed}${child}${unnamed}</Modules><Tags>${populated}</Tags><Programs/>`, empties: 2 },
      { label: 'skeleton compact wrapper after a grafted populated file', files: { [skeletonPath]: envelope('<Modules/><Tags/><Vendor><EncodedData/></Vendor><Programs/>') }, body: `<Modules/><Tags>${populated}</Tags><Vendor><EncodedData/></Vendor><Programs/>`, empties: 1 },
      { label: 'compact and populated wrappers in one physical file', files: { [`${root}/Tags/a.xml`]: sameFile }, body: `<Modules/><Tags>${sameFile}${populated}</Tags><Programs/>`, empties: 1 },
    ])('matches complete assembled evidence for $label', async test => {
      const files = { [skeletonPath]: envelope('<Modules/><Tags/><Programs/>'), ...test.files, [`${root}/Tags/b.xml`]: populated };
      const revision = await api.openExplodedPreview(source(synthetic(files)));
      const expected = api.parseDocumentString(envelope(test.body), 'l5x');
      expect(revision.parseResult.success).toBe(true);
      expect(comparable(revision.parseResult)).toEqual(comparable(expected));
      const compact = revision.parseResult.data!.encodedData.filter(item => Object.keys(item.attributes).length === 0);
      expect(compact).toHaveLength(test.empties);
      for (const item of compact) expect(item).toMatchObject({ attributes: {}, payload: '',
        capabilities: { inspectPayload: true, decodedView: false, semanticQuery: false } });
      expect(revision.parseResult.data!.encodedData.find(item => item.attributes.Name === 'Present')!.payload).toBe('raw&amp;\r\nopaque\r\ntail\r');
      for (const [path, original] of Object.entries(files)) expect(revision.readRaw(path)).toEqual(encode(original));
      const state = openedPreviewStates.get(revision)!;
      for (const [path, original] of Object.entries(test.files)) {
        const captured = xmlDecoder.readXml(original).data!;
        expect(state.assembly!.files.get(path)!.encodedData).toEqual(captured.encodedData);
        expect(state.assembly!.files.get(path)!.sourceElements).toEqual(captured.sourceElements);
      }
      // Preserve the existing standalone legacy decoder contract explicitly.
      expect(xmlDecoder.readXml('<EncodedData/>').data!.encodedData).toEqual([]);
    });

    it.each(['all', 'one'])('diagnoses missing populated evidence (%s records) instead of recollecting payload', async missing => {
      const decode = xmlDecoder.readXml;
      const fault = vi.spyOn(xmlDecoder, 'readXml').mockImplementation((input, options) => {
        const result = decode(input, options);
        return typeof input === 'string' && input.includes('Name="Present"') && result.data
          ? { ...result, data: { ...result.data, encodedData: missing === 'all' ? [] : result.data.encodedData.slice(1) } } : result;
      });
      const original = `<FutureTag><EncodedData/>${populated}</FutureTag>`;
      const path = `${root}/Tags/b.xml`, files = synthetic({ [skeletonPath]: envelope('<Tags/><Programs/>'), [path]: original });
      try {
        const revision = await api.openExplodedPreview(source(files));
        expect(revision.integrity.status).toBe('valid');
        expect(revision.parseResult.success).toBe(false);
        expect(revision.diagnostics).toContainEqual(expect.objectContaining({ code: 'INCOMPLETE_PREVIEW_ENCODED_DATA', path }));
        expect(revision.readRaw(path)).toEqual(encode(original));
      } finally { fault.mockRestore(); }
    });
  });

  it('keeps the original absolute deadline through chunked strict validation and still releases raw bytes', async () => {
    const bytes = synthetic({ [skeletonPath]: envelope(`<Vendor>${'x'.repeat(20_000)}</Vendor><Programs/>`) });
    let now = 0;
    const clock = vi.spyOn(performance, 'now').mockImplementation(() => now);
    const write = SaxesParser.prototype.write;
    const chunks = vi.spyOn(SaxesParser.prototype, 'write').mockImplementation(function (chunk) {
      const result = write.call(this, chunk); now = 10_001; return result;
    });
    try {
      const revision = await api.openExplodedPreview(source(bytes), { timeoutMs: 10_000 });
      expect(revision.integrity.status).toBe('valid');
      expect(revision.parseResult.success).toBe(false);
      expect(revision.diagnostics).toContainEqual(expect.objectContaining({ code: 'PARSE_TIMEOUT', path: skeletonPath }));
      expect(chunks).toHaveBeenCalledTimes(1);
      expect(revision.readRaw(skeletonPath)).toEqual(bytes[skeletonPath]);
    } finally { chunks.mockRestore(); clock.mockRestore(); }
  });

  it('runs the existing XML resource guards before the strict validator', async () => {
    const chunks = vi.spyOn(SaxesParser.prototype, 'write');
    try {
      const revision = await api.openExplodedPreview(source(synthetic({})), { resourceLimits: { maxXmlNodes: 1 } });
      expect(revision.parseResult.success).toBe(false);
      expect(revision.diagnostics).toContainEqual(expect.objectContaining({ code: 'XML_NODE_LIMIT_EXCEEDED', path: skeletonPath }));
      expect(chunks).not.toHaveBeenCalled();
    } finally { chunks.mockRestore(); }
  });

  it('reports one terminal deadline failure if it expires during final normalization', async () => {
    let now = 0;
    const clock = vi.spyOn(performance, 'now').mockImplementation(() => now);
    const finalize = registration.finalizeController;
    const normalization = vi.spyOn(registration, 'finalizeController').mockImplementation((...args) => {
      const result = finalize(...args); now = 10_001; return result;
    });
    try {
      const revision = await api.openExplodedPreview(source(paired('previous')), { timeoutMs: 10_000 });
      expect(normalization).toHaveBeenCalledTimes(1);
      expect(revision.integrity.status).toBe('valid');
      expect(revision.parseResult.success).toBe(false);
      expect(revision.diagnostics.filter(issue => issue.code === 'PARSE_TIMEOUT')).toHaveLength(1);
      expect(revision.readRaw(routinePath)).toBeDefined();
    } finally { normalization.mockRestore(); clock.mockRestore(); }
  });
});
