import { createHash } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { capturePreviewSnapshot, verifyPreviewManifest } from '../../src/parsers/exploded-preview/inventory';
import { readXml } from '../../src/parsers/l5x/read-xml';
import { L5XParser } from '../../src/parsers/l5x';
import { DEFAULT_PARSER_RESOURCE_LIMITS } from '../../src/parsers/resource-guards';

const bytes = (text: string) => new TextEncoder().encode(text);
const cleanup: Array<{ dispose(): void }> = [];
async function operation(options?: import('../../src/parsers/exploded-preview/operation').PreviewOperationOptions) {
  const { createPreviewOperation } = await import('../../src/parsers/exploded-preview/operation');
  const result = createPreviewOperation(options);
  cleanup.push(result);
  return result;
}
const source = (files: Record<string, Uint8Array>, advertisedSize?: number) => ({
  entries: Object.entries(files).map(([path, data]) => ({ path, sizeBytes: advertisedSize ?? data.byteLength })),
  readBytes: vi.fn(async (path: string) => files[path]),
});
const manifestFiles = (files: Record<string, Uint8Array>) => ({ ...files, 'manifest.json': bytes(JSON.stringify({
  schemaVersion: 2,
  source: { path: 'not-present.ACD', sha256: '0'.repeat(64), sizeBytes: 0 },
  generator: { helperVersion: 'test', vendorRevision: 'test', formatVersion: 2, configurationSha256: '0'.repeat(64) },
  files: Object.entries(files).map(([path, data]) => ({ path, sizeBytes: data.byteLength,
    sha256: createHash('sha256').update(data).digest('hex') })),
})) });

afterEach(() => {
  cleanup.splice(0).forEach(item => item.dispose());
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('one preview operation budget', () => {
  it('reports the configured shared node ceiling separately from the remaining file allowance', async () => {
    const limited = await operation();
    limited.chargeNodes(67_293, 'previous.xml');
    const result = limited.decodeXml('<Tag>' + '<X/>'.repeat(67_692) + '</Tag>', 'next.xml');
    expect(result).toMatchObject({ success: false, errors: [{ code: 'XML_NODE_LIMIT_EXCEEDED', location: { path: 'next.xml' } }] });
    expect(result.errors?.[0].message).toContain('shared limit of 100,000');
    expect(result.errors?.[0].message).toContain('remaining allowance for this file was 32,707');
  });
  it('preserves legacy defaults and enforces self-closing element depth', () => {
    expect(DEFAULT_PARSER_RESOURCE_LIMITS).toEqual({ maxSourceBytes: 10 * 1024 * 1024, maxXmlNodes: 100_000, maxXmlDepth: 64 });
    expect(readXml('<A />', { resourceLimits: { maxXmlDepth: 1 } }).success).toBe(true);
    expect(readXml('<A><B /></A>', { resourceLimits: { maxXmlDepth: 1 } })).toMatchObject({
      success: false, errors: [{ code: 'XML_DEPTH_LIMIT_EXCEEDED' }],
    });
    const source = '<RSLogix5000Content TargetName="C" TargetType="Controller"><Controller Name="C" /></RSLogix5000Content>';
    const parser = new L5XParser();
    for (const result of [parser.parseDocument(source, { resourceLimits: { maxXmlDepth: 1 } }),
      parser.validate(source, { resourceLimits: { maxXmlDepth: 1 } })]) {
      expect(result).toMatchObject({ success: false, errors: [{ code: 'XML_DEPTH_LIMIT_EXCEEDED' }] });
    }
  });

  it('charges actual bytes once, accepts the exact boundary and detects understated reader hints', async () => {
    const op = await operation({ resourceLimits: { maxSourceBytes: 8 }, readConcurrency: 1 });
    const snapshot = await capturePreviewSnapshot(source({ 'a.xml': bytes('<A/>'), 'b.xml': bytes('<B/>') }, 0), op);
    expect(snapshot.diagnostics).toEqual([]);
    expect(op.usage.bytes).toBe(8);
    expect(op.decodeXml(snapshot.readRaw('a.xml')!.buffer as ArrayBuffer, 'a.xml').success).toBe(true);
    expect(op.decodeXml(snapshot.readRaw('b.xml')!.buffer as ArrayBuffer, 'b.xml').success).toBe(true);
    expect(op.usage.bytes).toBe(8);
    const exceeded = await operation({ resourceLimits: { maxSourceBytes: 8 }, readConcurrency: 1 });
    const stopped = await capturePreviewSnapshot(source({ 'a.xml': bytes('<A />'), 'b.xml': bytes('<B />') }, 1), exceeded);
    expect(stopped.diagnostics).toContainEqual(expect.objectContaining({ code: 'SOURCE_BYTE_LIMIT_EXCEEDED', path: 'b.xml' }));
    expect(stopped.readRaw('a.xml')).toEqual(bytes('<A />'));
    expect(stopped.readRaw('b.xml')).toBeUndefined();
    expect(exceeded.decodeXml('<C/>', 'c.xml')).toMatchObject({ success: false, errors: [{ code: 'SOURCE_BYTE_LIMIT_EXCEEDED' }] });
  });

  it('rejects a known oversized reader hint before invoking a whole-file supplier without charging the hint', async () => {
    const op = await operation({ resourceLimits: { maxSourceBytes: 8 } });
    const input = source({ 'large.xml': new Uint8Array() }, 1_000_000_000);
    const snapshot = await capturePreviewSnapshot(input, op);
    expect(input.readBytes).not.toHaveBeenCalled();
    expect(op.usage.bytes).toBe(0);
    expect(snapshot.diagnostics).toContainEqual(expect.objectContaining({ code: 'SOURCE_BYTE_LIMIT_EXCEEDED', path: 'large.xml' }));
  });

  it('bounds aggregate accepted reader hints before I/O but charges only actual returned bytes at the boundary', async () => {
    const oversized = await operation({ resourceLimits: { maxSourceBytes: 8 } });
    const input = source({ a: bytes('x'), b: bytes('x') }, 5);
    const rejected = await capturePreviewSnapshot(input, oversized);
    expect(input.readBytes).not.toHaveBeenCalled();
    expect(oversized.usage.bytes).toBe(0);
    expect(rejected.diagnostics).toContainEqual(expect.objectContaining({ code: 'SOURCE_BYTE_LIMIT_EXCEEDED' }));
    const boundary = await operation({ resourceLimits: { maxSourceBytes: 8 } });
    const accepted = await capturePreviewSnapshot(source({ a: bytes('x'), b: bytes('x') }, 4), boundary);
    expect(accepted.diagnostics).toEqual([]);
    expect(boundary.usage.bytes).toBe(2);
  });

  it('excludes rejected paths from reader hints and treats manifest sizes only as integrity evidence', async () => {
    const op = await operation({ resourceLimits: { maxSourceBytes: 1 } });
    const readBytes = vi.fn(async () => bytes('x'));
    const snapshot = await capturePreviewSnapshot({ entries: [
      { path: '../rejected', sizeBytes: 1_000_000_000 }, { path: 'safe', sizeBytes: 1 },
    ], readBytes }, op);
    expect(readBytes).toHaveBeenCalledExactlyOnceWith('safe');
    expect(snapshot.readRaw('safe')).toEqual(bytes('x'));
    const files = manifestFiles({ a: bytes('x') });
    const manifest = JSON.parse(new TextDecoder().decode(files['manifest.json']));
    manifest.files[0].sizeBytes = 1_000_000_000;
    files['manifest.json'] = bytes(JSON.stringify(manifest));
    const validCapture = await capturePreviewSnapshot(source(files), await operation({ resourceLimits: { maxSourceBytes: 2000 } }));
    const result = await verifyPreviewManifest(validCapture);
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'PREVIEW_SIZE_MISMATCH', path: 'a' }));
    expect(result.diagnostics.some(item => item.code === 'SOURCE_BYTE_LIMIT_EXCEEDED')).toBe(false);
  });

  it('shares an XML element allowance across individually legal fragments before allocating the next tree', async () => {
    const exact = await operation({ resourceLimits: { maxXmlNodes: 4 } });
    expect(exact.decodeXml('<A><B/></A>', 'first.xml').success).toBe(true);
    expect(exact.decodeXml('<C><D/></C>', 'second.xml').success).toBe(true);
    expect(exact.usage.xmlNodes).toBe(4);
    const limited = await operation({ resourceLimits: { maxXmlNodes: 3 } });
    expect(limited.decodeXml('<A><B/></A>', 'first.xml').success).toBe(true);
    expect(limited.decodeXml('<C><D/></C>', 'second.xml')).toMatchObject({ success: false,
      errors: [{ code: 'XML_NODE_LIMIT_EXCEEDED', location: { path: 'second.xml' } }] });
    expect(limited.decodeXml('<E/>', 'later.xml').success).toBe(false);
  });

  it('applies depth per fragment and charges generated ST lines to the same node allowance', async () => {
    const depth = await operation({ resourceLimits: { maxXmlDepth: 1 } });
    expect(depth.decodeXml('<A><B/></A>', 'deep.xml')).toMatchObject({ success: false,
      errors: [{ code: 'XML_DEPTH_LIMIT_EXCEEDED', location: { path: 'deep.xml' } }] });
    const lines = await operation({ resourceLimits: { maxXmlNodes: 3 } });
    expect(lines.decodeXml('<STContent/>', 'Logic.xml').success).toBe(true);
    lines.chargeGeneratedLines(2, 'Logic.st');
    expect(lines.usage.xmlNodes).toBe(3);
    expect(() => lines.chargeGeneratedLines(1, 'Logic.st')).toThrow();
    expect(lines.failure).toMatchObject({ code: 'XML_NODE_LIMIT_EXCEEDED', location: { path: 'Logic.st' } });
  });

  it('rejects too many observed files before indexing or supplier reads', async () => {
    const op = await operation({ resourceLimits: { maxFiles: 2 } });
    const input = source({ 'a.xml': bytes(''), 'b.xml': bytes(''), 'c.xml': bytes('') });
    const snapshot = await capturePreviewSnapshot(input, op);
    expect(input.readBytes).not.toHaveBeenCalled();
    expect(snapshot.diagnostics).toContainEqual(expect.objectContaining({ code: 'PREVIEW_FILE_LIMIT_EXCEEDED' }));
  });

  it.each([false, true])('accounts for every conflicting ancestor/descendant with lexical interlopers (reversed %s)', async reverse => {
    const paths = ['a', 'a-0', 'a/b', 'a/b/c', 'a/c', 'a/b-0', 'a/b-0/child', 'other', 'other/routine', 'z-ok.xml'];
    const input = { entries: (reverse ? [...paths].reverse() : paths).map(path => ({ path, sizeBytes: 0 })),
      readBytes: vi.fn(async () => new Uint8Array()) };
    const snapshot = await capturePreviewSnapshot(input, await operation());
    expect(snapshot.entries.map(entry => entry.path)).toEqual(['a-0', 'z-ok.xml']);
    expect(snapshot.diagnostics.filter(item => item.code === 'PREVIEW_PATH_CONFLICT').map(item => item.path))
      .toEqual(['a', 'a/b', 'a/b-0', 'a/b-0/child', 'a/b/c', 'a/c', 'other', 'other/routine']);
    expect(input.readBytes.mock.calls.map(call => call[0])).toEqual(['a-0', 'z-ok.xml']);
  });

  it('indexes one deeply nested path within an ample operation deadline', async () => {
    // The old per-ancestor slice/join loop repeatedly rebuilt ~16k prefixes and
    // exhausted this deadline; bounded scanning only visits the supplied path.
    const path = 'd/'.repeat(15_999) + 'payload.xml';
    const input = source({ [path]: new Uint8Array() });
    const snapshot = await capturePreviewSnapshot(input, await operation({ timeoutMs: 1000 }));
    expect(snapshot.diagnostics).toEqual([]);
    expect(input.readBytes).toHaveBeenCalledExactlyOnceWith(path);
  }, 5000);

  it('bounds manifest declarations before indexing/freezing/hashing without double-counting an ordinary inventory', async () => {
    const op = await operation({ resourceLimits: { maxFiles: 3 } });
    const ordinary = await capturePreviewSnapshot(source(manifestFiles({ 'a.xml': bytes('a'), 'b.xml': bytes('b') })), op);
    expect((await verifyPreviewManifest(ordinary)).status).toBe('valid');
    expect(op.usage.files).toBe(3);
    const small = await operation({ resourceLimits: { maxFiles: 2 } });
    const oversized = manifestFiles({ 'a.xml': bytes(''), 'b.xml': bytes(''), 'c.xml': bytes('') });
    const captured = await capturePreviewSnapshot(source({ 'manifest.json': oversized['manifest.json'] }), small);
    const hash = vi.spyOn(globalThis.crypto.subtle, 'digest');
    const result = await verifyPreviewManifest(captured);
    expect(result.status).toBe('invalid');
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'PREVIEW_FILE_LIMIT_EXCEEDED', path: 'manifest.json' }));
    expect(hash).not.toHaveBeenCalled();
    expect(result.manifest).toBeUndefined();
  });

  it('runs only the configured number of supplier calls concurrently', async () => {
    const op = await operation({ readConcurrency: 2 });
    let active = 0;
    let maximum = 0;
    const pending = new Map<string, (value: Uint8Array) => void>();
    const readBytes = vi.fn((path: string) => {
      active++;
      maximum = Math.max(maximum, active);
      return new Promise<Uint8Array>(resolve => pending.set(path, resolve)).finally(() => { active--; });
    });
    const capture = capturePreviewSnapshot({ entries: ['a', 'b', 'c', 'd'].map(path => ({ path, sizeBytes: 1 })), readBytes }, op);
    await vi.waitFor(() => expect(readBytes).toHaveBeenCalledTimes(2));
    for (const [path, resolve] of [...pending]) { pending.delete(path); resolve(bytes('x')); }
    await vi.waitFor(() => expect(readBytes).toHaveBeenCalledTimes(4));
    for (const resolve of pending.values()) resolve(bytes('x'));
    const snapshot = await capture;
    expect(maximum).toBe(2);
    expect(snapshot.entries.every(entry => entry.state === 'captured')).toBe(true);
  });

  it('uses one absolute deadline across successive reads and later verification/decoding', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
    const op = await operation({ timeoutMs: 10, readConcurrency: 1 });
    const input = source({ 'a': bytes('a'), 'b': bytes('b'), 'c': bytes('c') });
    input.readBytes.mockImplementation(async path => { vi.advanceTimersByTime(6); return bytes(path); });
    const snapshot = await capturePreviewSnapshot(input, op);
    expect(input.readBytes).toHaveBeenCalledTimes(2);
    expect(snapshot.readRaw('a')).toEqual(bytes('a'));
    expect(snapshot.readRaw('b')).toBeUndefined();
    expect(snapshot.diagnostics).toContainEqual(expect.objectContaining({ code: 'PARSE_TIMEOUT' }));
    expect((await verifyPreviewManifest(snapshot)).diagnostics).toContainEqual(expect.objectContaining({ code: 'PARSE_TIMEOUT' }));
    expect(op.decodeXml('<A/>', 'a.xml')).toMatchObject({ success: false, errors: [{ code: 'PARSE_TIMEOUT' }] });
  });

  it('releases a reader that synchronously aborts the caller and returns a promise that never settles', async () => {
    const controller = new AbortController();
    const op = await operation({ signal: controller.signal });
    const readBytes = vi.fn(() => { controller.abort(); return new Promise<Uint8Array>(() => {}); });
    const snapshot = await capturePreviewSnapshot({ entries: [{ path: 'hung.xml', sizeBytes: 1 }], readBytes }, op);
    expect(snapshot.diagnostics).toContainEqual(expect.objectContaining({ code: 'PARSE_CANCELLED' }));
    expect(snapshot.readRaw('hung.xml')).toBeUndefined();
  }, 1000);

  it('times out a never-settling read without any supplier completion and clears its timer', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
    const op = await operation({ timeoutMs: 5 });
    const readBytes = vi.fn(() => new Promise<Uint8Array>(() => {}));
    const capturing = capturePreviewSnapshot({ entries: [{ path: 'hung.xml', sizeBytes: 1 }], readBytes }, op);
    for (let turn = 0; turn < 3; turn++) await Promise.resolve();
    expect(readBytes).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(5);
    expect((await capturing).diagnostics).toContainEqual(expect.objectContaining({ code: 'PARSE_TIMEOUT' }));
    expect(vi.getTimerCount()).toBe(0);
  }, 1000);

  it('does no I/O when the caller was already cancelled before opening', async () => {
    const controller = new AbortController();
    controller.abort();
    const op = await operation({ signal: controller.signal });
    const input = source({ a: bytes('a') });
    const snapshot = await capturePreviewSnapshot(input, op);
    expect(input.readBytes).not.toHaveBeenCalled();
    expect(snapshot.diagnostics).toContainEqual(expect.objectContaining({ code: 'PARSE_CANCELLED' }));
  });

  it('releases every worker when one exceeds bytes while a sibling never settles, and handles late rejection', async () => {
    const op = await operation({ resourceLimits: { maxSourceBytes: 1 }, readConcurrency: 2 });
    let rejectLate: (reason: Error) => void = () => {};
    const readBytes = vi.fn((path: string) => path === 'a-hung'
      ? new Promise<Uint8Array>((_resolve, reject) => { rejectLate = reject; }) : Promise.resolve(bytes('xx')));
    const snapshot = await capturePreviewSnapshot({ entries: ['a-hung', 'b-large'].map(path => ({ path, sizeBytes: 0 })), readBytes }, op);
    expect(readBytes).toHaveBeenCalledTimes(2);
    expect(snapshot.diagnostics).toContainEqual(expect.objectContaining({ code: 'SOURCE_BYTE_LIMIT_EXCEEDED', path: 'b-large' }));
    rejectLate(new Error('late supplier rejection'));
    await new Promise(resolve => setImmediate(resolve));
    expect(snapshot.readRaw('a-hung')).toBeUndefined();
    expect(snapshot.readRaw('b-large')).toBeUndefined();
  }, 1000);

  it('ignores late successful completion after cancellation and cleans its caller listener', async () => {
    const controller = new AbortController();
    const add = vi.spyOn(controller.signal, 'addEventListener');
    const remove = vi.spyOn(controller.signal, 'removeEventListener');
    const op = await operation({ signal: controller.signal, readConcurrency: 1 });
    let complete: (value: Uint8Array) => void = () => {};
    const readBytes = vi.fn(() => new Promise<Uint8Array>(resolve => { complete = resolve; }));
    const capture = capturePreviewSnapshot({ entries: ['a', 'b'].map(path => ({ path, sizeBytes: 1 })), readBytes }, op);
    await vi.waitFor(() => expect(readBytes).toHaveBeenCalledTimes(1));
    controller.abort();
    const snapshot = await capture;
    complete(bytes('late'));
    await new Promise(resolve => setImmediate(resolve));
    expect(snapshot.readRaw('a')).toBeUndefined();
    expect(readBytes).toHaveBeenCalledTimes(1);
    op.dispose();
    expect(add.mock.calls.filter(call => call[0] === 'abort')).toHaveLength(1);
    expect(remove.mock.calls.filter(call => call[0] === 'abort')).toHaveLength(1);
  });

  it('cancels an uncooperative hash with the same operation context and preserves raw access', async () => {
    const controller = new AbortController();
    const op = await operation({ signal: controller.signal });
    const snapshot = await capturePreviewSnapshot(source(manifestFiles({ 'a': bytes('a') })), op);
    const hash = vi.spyOn(globalThis.crypto.subtle, 'digest').mockImplementation(() => new Promise<ArrayBuffer>(() => {}));
    const verifying = verifyPreviewManifest(snapshot);
    await vi.waitFor(() => expect(hash).toHaveBeenCalledTimes(1));
    controller.abort();
    const result = await verifying;
    expect(result.status).toBe('invalid');
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'PARSE_CANCELLED' }));
    expect(snapshot.readRaw('a')).toEqual(bytes('a'));
  }, 1000);

  it('retains healthy decoding after a bounded file-local malformed XML failure', async () => {
    const op = await operation();
    expect(op.decodeXml('<A><Broken></A>', 'bad.xml')).toMatchObject({ success: false, errors: [{ code: 'INVALID_XML' }] });
    expect(op.decodeXml('<Good/>', 'later.xml').success).toBe(true);
    expect(op.failure).toBeUndefined();
  });


  it('charges scanned elements from malformed files to the same cumulative allowance', async () => {
    const op = await operation({ resourceLimits: { maxXmlNodes: 4 } });
    expect(op.decodeXml('<A><Broken></A>', 'bad.xml')).toMatchObject({ success: false, errors: [{ code: 'INVALID_XML' }] });
    expect(op.usage.xmlNodes).toBe(2);
    expect(op.decodeXml('<Good><Child/></Good>', 'healthy.xml').success).toBe(true);
    expect(op.usage.xmlNodes).toBe(4);
    expect(op.decodeXml('<Later/>', 'later.xml')).toMatchObject({ success: false,
      errors: [{ code: 'XML_NODE_LIMIT_EXCEEDED', location: { path: 'later.xml' } }] });
  });

  it.each([
    { resourceLimits: { maxFiles: NaN } }, { resourceLimits: { maxSourceBytes: Infinity } },
    { resourceLimits: { maxXmlNodes: -1 } }, { resourceLimits: { maxXmlDepth: 1.5 } }, { readConcurrency: 0 },
  ])('rejects invalid preview budget options %j before I/O', async options => {
    const op = await operation(options);
    const input = source({ a: bytes('a') });
    const snapshot = await capturePreviewSnapshot(input, op);
    expect(snapshot.diagnostics).toContainEqual(expect.objectContaining({ code: 'INVALID_PREVIEW_LIMIT' }));
    expect(input.readBytes).not.toHaveBeenCalled();
  });
});
