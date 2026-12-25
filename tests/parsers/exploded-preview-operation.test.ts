import { afterEach, describe, expect, it, vi } from 'vitest';
import { indexExplodedPreview, parseDocumentString } from '../../src';
import { createPreviewOperation, type PreviewOperationOptions } from '../../src/parsers/exploded-preview/operation';
import { readXml } from '../../src/parsers/l5x/read-xml';
import { DEFAULT_PARSER_RESOURCE_LIMITS } from '../../src/parsers/resource-guards';
import { previewFiles, previewOptions, previewOptionsPath, previewRoot, previewSource } from '../preview-source';

const encode = (text: string) => new TextEncoder().encode(text);
const cleanup: Array<{ dispose(): void }> = [];
function operation(options?: PreviewOperationOptions) {
  const result = createPreviewOperation(options);
  cleanup.push(result);
  return result;
}
const tags = (count: number) => previewFiles(Object.fromEntries(Array.from({ length: count }, (_, index) =>
  [`${previewRoot}/Tags/T${index}.xml`, `<Tag Name="T${index}" DataType="DINT"/>`])));

afterEach(() => {
  cleanup.splice(0).forEach(item => item.dispose());
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('one preview operation budget', () => {
  it('reports the configured shared node ceiling separately from the remaining file allowance', () => {
    const limited = operation();
    limited.chargeNodes(267_293, 'previous.xml');
    const result = limited.decodeXml(encode('<Tag>' + '<X/>'.repeat(67_692) + '</Tag>'), 'next.xml');
    expect(result).toMatchObject({ success: false, errors: [{ code: 'XML_NODE_LIMIT_EXCEEDED', location: { path: 'next.xml' } }] });
    expect(result.errors?.[0].message).toContain('shared limit of 300,000');
    expect(result.errors?.[0].message).toContain('remaining allowance for this file was 32,707');
  });

  it('keeps the default limits and counts a self-closing element in the depth', () => {
    expect(DEFAULT_PARSER_RESOURCE_LIMITS).toEqual({ maxSourceBytes: 10 * 1024 * 1024, maxXmlNodes: 300_000, maxXmlDepth: 64 });
    expect(readXml('<A />', { resourceLimits: { maxXmlDepth: 1 } }).success).toBe(true);
    expect(readXml('<A><B /></A>', { resourceLimits: { maxXmlDepth: 1 } })).toMatchObject({
      success: false, errors: [{ code: 'XML_DEPTH_LIMIT_EXCEEDED' }],
    });
    const source = '<RSLogix5000Content TargetName="C" TargetType="Controller"><Controller Name="C" /></RSLogix5000Content>';
    expect(parseDocumentString(source, 'l5x', { resourceLimits: { maxXmlDepth: 1 } })).toMatchObject({
      success: false, errors: [{ code: 'XML_DEPTH_LIMIT_EXCEEDED' }],
    });
  });

  it('accepts the exact byte limit and stops all later work above it', () => {
    const op = operation({ resourceLimits: { maxSourceBytes: 8 } });
    op.chargeBytes(8, 'a.xml');
    expect(op.usage.bytes).toBe(8);
    expect(() => op.chargeBytes(1, 'b.xml')).toThrow();
    expect(op.failure).toMatchObject({ code: 'SOURCE_BYTE_LIMIT_EXCEEDED', location: { path: 'b.xml' } });
    expect(op.decodeXml(encode('<C/>'), 'c.xml')).toMatchObject({ success: false, errors: [{ code: 'SOURCE_BYTE_LIMIT_EXCEEDED' }] });
  });

  it('shares one XML element allowance across files', () => {
    const exact = operation({ resourceLimits: { maxXmlNodes: 4 } });
    expect(exact.decodeXml(encode('<A><B/></A>'), 'first.xml').success).toBe(true);
    expect(exact.decodeXml(encode('<C><D/></C>'), 'second.xml').success).toBe(true);
    expect(exact.usage.xmlNodes).toBe(4);
    const limited = operation({ resourceLimits: { maxXmlNodes: 3 } });
    expect(limited.decodeXml(encode('<A><B/></A>'), 'first.xml').success).toBe(true);
    expect(limited.decodeXml(encode('<C><D/></C>'), 'second.xml')).toMatchObject({ success: false,
      errors: [{ code: 'XML_NODE_LIMIT_EXCEEDED', location: { path: 'second.xml' } }] });
    expect(limited.decodeXml(encode('<E/>'), 'later.xml').success).toBe(false);
  });

  it('applies the depth to each file and charges generated structured-text lines as elements', () => {
    expect(operation({ resourceLimits: { maxXmlDepth: 1 } }).decodeXml(encode('<A><B/></A>'), 'deep.xml')).toMatchObject({ success: false,
      errors: [{ code: 'XML_DEPTH_LIMIT_EXCEEDED', location: { path: 'deep.xml' } }] });
    const lines = operation({ resourceLimits: { maxXmlNodes: 3 } });
    expect(lines.decodeXml(encode('<STContent/>'), 'Logic.xml').success).toBe(true);
    lines.chargeGeneratedLines(2, 'Logic.st');
    expect(lines.usage.xmlNodes).toBe(3);
    expect(() => lines.chargeGeneratedLines(1, 'Logic.st')).toThrow();
    expect(lines.failure).toMatchObject({ code: 'XML_NODE_LIMIT_EXCEEDED', location: { path: 'Logic.st' } });
  });

  it('continues after a malformed file and still charges the elements that it scanned', () => {
    const op = operation({ resourceLimits: { maxXmlNodes: 4 } });
    expect(op.decodeXml(encode('<A><Broken></A>'), 'bad.xml')).toMatchObject({ success: false, errors: [{ code: 'INVALID_XML' }] });
    expect(op.failure).toBeUndefined();
    expect(op.usage.xmlNodes).toBe(2);
    expect(op.decodeXml(encode('<Good><Child/></Good>'), 'healthy.xml').success).toBe(true);
    expect(op.usage.xmlNodes).toBe(4);
    expect(op.decodeXml(encode('<Later/>'), 'later.xml')).toMatchObject({ success: false,
      errors: [{ code: 'XML_NODE_LIMIT_EXCEEDED', location: { path: 'later.xml' } }] });
  });

  it('uses one absolute deadline for successive reads and decoding', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
    const op = operation({ timeoutMs: 10 });
    const read = () => { vi.advanceTimersByTime(6); return 'bytes'; };
    await expect(op.wait(read, 'a')).resolves.toBe('bytes');
    await expect(op.wait(read, 'b')).rejects.toMatchObject({ issue: { code: 'PARSE_TIMEOUT' } });
    expect(op.decodeXml(encode('<A/>'), 'a.xml')).toMatchObject({ success: false, errors: [{ code: 'PARSE_TIMEOUT' }] });
  });

  it('stops work that passes the deadline before the timer can run', () => {
    const now = vi.spyOn(performance, 'now').mockReturnValue(0);
    const op = operation({ timeoutMs: 1000 });
    op.check('first.xml');
    now.mockReturnValue(1000);
    expect(() => op.check('second.xml')).toThrowError(expect.objectContaining({ issue: expect.objectContaining({ code: 'PARSE_TIMEOUT', location: { path: 'second.xml' } }) }));
  });

  it('refuses more work after the operation has finished', () => {
    const op = operation();
    op.dispose();
    expect(() => op.check('late.xml')).toThrowError(expect.objectContaining({ issue: expect.objectContaining({ code: 'PREVIEW_OPERATION_CLOSED' }) }));
  });

  it('times out a read that never settles and clears its timer', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
    const op = operation({ timeoutMs: 5 });
    const reading = op.wait(() => new Promise(() => {}), 'hung.xml');
    vi.advanceTimersByTime(5);
    await expect(reading).rejects.toMatchObject({ issue: { code: 'PARSE_TIMEOUT' } });
    expect(vi.getTimerCount()).toBe(0);
  }, 1000);

  it('releases a read that cancels the caller and never settles, and ignores its late rejection', async () => {
    const caller = new AbortController();
    const add = vi.spyOn(caller.signal, 'addEventListener'), remove = vi.spyOn(caller.signal, 'removeEventListener');
    const op = operation({ signal: caller.signal });
    let rejectLate: (reason: Error) => void = () => {};
    const reading = op.wait(() => { caller.abort(); return new Promise((_resolve, reject) => { rejectLate = reject; }); }, 'hung.xml');
    await expect(reading).rejects.toMatchObject({ issue: { code: 'PARSE_CANCELLED' } });
    rejectLate(new Error('late supplier rejection'));
    await new Promise(resolve => setImmediate(resolve));
    op.dispose();
    expect(add.mock.calls.filter(call => call[0] === 'abort')).toHaveLength(1);
    expect(remove.mock.calls.filter(call => call[0] === 'abort')).toHaveLength(1);
  }, 1000);
});

describe('limits of the preview index', () => {
  it('refuses too many files before it reads any of them', async () => {
    const source = previewSource(previewFiles()), readBytes = vi.fn(source.readBytes);
    const index = await indexExplodedPreview({ ...source, readBytes }, { resourceLimits: { maxFiles: 2 } });
    expect(index).toMatchObject({ available: false, diagnostics: [{ code: 'PREVIEW_FILE_LIMIT_EXCEEDED' }] });
    expect(readBytes).not.toHaveBeenCalled();
  });

  it('does not read when the caller has already cancelled', async () => {
    const source = previewSource(previewFiles()), readBytes = vi.fn(source.readBytes);
    const index = await indexExplodedPreview({ ...source, readBytes }, { signal: AbortSignal.abort() });
    expect(index).toMatchObject({ available: false, diagnostics: [{ code: 'PARSE_CANCELLED' }] });
    expect(readBytes).not.toHaveBeenCalled();
  });

  it('runs only the configured number of reads at the same time', async () => {
    const source = previewSource(tags(12));
    let active = 0, maximum = 0;
    const index = await indexExplodedPreview({ ...source, async readBytes(path, range) {
      maximum = Math.max(maximum, ++active);
      await new Promise(resolve => setTimeout(resolve, 1));
      active--;
      return source.readBytes(path, range);
    } }, { readConcurrency: 2 });
    expect(index.available).toBe(true);
    expect(index.declarations).toHaveLength(12);
    expect(maximum).toBe(2);
  });

  it.each([
    { resourceLimits: { maxFiles: NaN } }, { resourceLimits: { maxSourceBytes: Infinity } },
    { resourceLimits: { maxXmlNodes: -1 } }, { resourceLimits: { maxXmlDepth: 1.5 } }, { readConcurrency: 0 },
  ])('rejects the invalid options %j before it reads', async options => {
    const readBytes = vi.fn(async () => new TextEncoder().encode(previewOptions));
    const index = await indexExplodedPreview({ entries: [{ path: previewOptionsPath, sizeBytes: previewOptions.length }], readBytes }, options);
    expect(index).toMatchObject({ available: false, diagnostics: [{ code: 'INVALID_PREVIEW_LIMIT' }] });
    expect(readBytes).not.toHaveBeenCalled();
  });
});
