import { describe, expect, it, vi } from 'vitest';

const xml = new TextEncoder().encode('\uFEFF<Routine Name="🦓">\r\n</Routine>\r\n');
const nested = 'RSLogix5000Content/Programs/Main/Routines/Logic.xml';
const empty = 'RSLogix5000Content/Programs/Main/Routines/Empty.st';

describe('immutable preview byte snapshot', () => {
  it('captures nested UTF-8 and zero-byte inputs with deterministic paths and exact original bytes', async () => {
    const { capturePreviewSnapshot } = await import('../../src/parsers/exploded-preview/inventory');
    const entries = [{ path: nested, sizeBytes: xml.byteLength }, { path: empty, sizeBytes: 0 }];
    const readBytes = vi.fn(async (path: string) => path === nested ? xml : new Uint8Array());
    const first = await capturePreviewSnapshot({ entries, readBytes });
    const second = await capturePreviewSnapshot({ entries: [...entries].reverse(), readBytes });
    expect(first.diagnostics).toEqual([]);
    expect(first.entries).toEqual(second.entries);
    expect(first.entries.map(entry => entry.path)).toEqual([empty, nested]);
    expect(first.readRaw(nested)).toEqual(xml);
    expect(second.readRaw(nested)).toEqual(xml);
    expect(first.readRaw(empty)).toEqual(new Uint8Array());
    expect(first.getEntry(empty)).toMatchObject({ state: 'captured', sizeBytes: 0, capturedSizeBytes: 0 });
    expect(first.getEntry('missing.xml')).toBeUndefined();
    expect(first.readRaw('missing.xml')).toBeUndefined();
  });

  it('copies supplier views and every raw result instead of exposing mutable captured bytes', async () => {
    const { capturePreviewSnapshot } = await import('../../src/parsers/exploded-preview/inventory');
    // Buffer.slice() returns a view, unlike Uint8Array.slice(). Snapshot code must
    // copy either kind rather than relying on the supplier object's slice method.
    const backing = Buffer.from([99, 1, 2, 3, 99]);
    const supplied = backing.subarray(1, 4);
    const readBytes = vi.fn().mockResolvedValueOnce(supplied).mockResolvedValue(new Uint8Array([9, 9, 9]));
    const sourceEntry = { path: 'Data.bin', sizeBytes: 3 };
    const snapshot = await capturePreviewSnapshot({ entries: [sourceEntry], readBytes });
    supplied.fill(7);
    sourceEntry.path = 'Changed.bin';
    sourceEntry.sizeBytes = 99;
    expect(snapshot.readRaw('Data.bin')).toEqual(new Uint8Array([1, 2, 3]));
    const raw = snapshot.readRaw('Data.bin')!;
    raw.fill(8);
    expect(snapshot.readRaw('Data.bin')).toEqual(new Uint8Array([1, 2, 3]));
    expect(snapshot.getEntry('Data.bin')).toMatchObject({ path: 'Data.bin', sizeBytes: 3, capturedSizeBytes: 3 });
    expect(readBytes).toHaveBeenCalledTimes(1);
    expect(Object.isFrozen(snapshot)).toBe(true);
    expect(Object.isFrozen(snapshot.entries)).toBe(true);
    expect(Object.isFrozen(snapshot.getEntry('Data.bin'))).toBe(true);
  });

  it('exposes canonical slash paths but calls the supplier with its original safe entry path', async () => {
    const { capturePreviewSnapshot } = await import('../../src/parsers/exploded-preview/inventory');
    const suppliedPath = 'RSLogix5000Content\\Programs\\Main\\Logic.xml';
    const readBytes = vi.fn(async () => xml);
    const snapshot = await capturePreviewSnapshot({ entries: [{ path: suppliedPath, sizeBytes: xml.byteLength }], readBytes });
    const canonical = 'RSLogix5000Content/Programs/Main/Logic.xml';
    expect(snapshot.entries[0].path).toBe(canonical);
    expect(readBytes).toHaveBeenCalledExactlyOnceWith(suppliedPath);
    expect(snapshot.readRaw(canonical)).toEqual(xml);
    expect(snapshot.readRaw(suppliedPath)).toEqual(xml);
    expect(snapshot.readRaw('../' + canonical)).toBeUndefined();
  });

  it('validates and reads exactly the same one-time supplier path value', async () => {
    const { capturePreviewSnapshot } = await import('../../src/parsers/exploded-preview/inventory');
    let accesses = 0;
    const entry = { get path() { return ++accesses === 1 ? 'safe.xml' : '../escape.xml'; }, sizeBytes: xml.byteLength };
    const readBytes = vi.fn(async () => xml);
    const snapshot = await capturePreviewSnapshot({ entries: [entry], readBytes });
    expect(readBytes).toHaveBeenCalledExactlyOnceWith('safe.xml');
    expect(accesses).toBe(1);
    expect(snapshot.readRaw('safe.xml')).toEqual(xml);
    expect(snapshot.readRaw('../escape.xml')).toBeUndefined();
  });

  it('reports the original rejected one-time path value even when its getter later changes', async () => {
    const { capturePreviewSnapshot } = await import('../../src/parsers/exploded-preview/inventory');
    let accesses = 0;
    const entry = { get path() { return ++accesses === 1 ? '../escape.xml' : 'safe.xml'; }, sizeBytes: 1 };
    const readBytes = vi.fn(async () => xml);
    const snapshot = await capturePreviewSnapshot({ entries: [entry], readBytes });
    expect(readBytes).not.toHaveBeenCalled();
    expect(accesses).toBe(1);
    expect(snapshot.diagnostics).toContainEqual(expect.objectContaining({ code: 'INVALID_PREVIEW_PATH', path: '../escape.xml' }));
  });

  it.each([
    '', '/absolute.xml', '\\absolute.xml', 'C:/absolute.xml', 'C:\\absolute.xml', 'C:relative.xml',
    '//server/share/file.xml', '\\\\server\\share\\file.xml', '../parent.xml', 'a/../b.xml',
    'a\\..\\b.xml', './file.xml', 'a//file.xml', 'a/./file.xml', 'a.xml:stream', 'null\0.xml',
  ])('rejects unsafe path %j before requesting any bytes for it', async path => {
    const { capturePreviewSnapshot } = await import('../../src/parsers/exploded-preview/inventory');
    const readBytes = vi.fn(async () => xml);
    const snapshot = await capturePreviewSnapshot({ entries: [{ path, sizeBytes: 1 }], readBytes });
    expect(readBytes).not.toHaveBeenCalled();
    expect(snapshot.entries).toEqual([]);
    expect(snapshot.diagnostics).toContainEqual(expect.objectContaining({ code: 'INVALID_PREVIEW_PATH', path }));
    expect(snapshot.readRaw(path)).toBeUndefined();
  });

  it.each([
    'NUL.xml', 'CON', 'aux.txt', 'PRN.log', 'COM1.xml', 'COM9', 'LPT1.st', 'LPT9',
    'COM¹.txt', 'com²', 'COM³.xml', 'LPT¹.xml', 'LPT².xml', 'lpt³', 'Owner/NUL.xml',
    'NUL .xml', 'COM1 .txt', 'owner/LPT² .st', 'con .xml', 'PRN  .log',
    'CONIN$', 'CONOUT$', 'conin$.xml', 'CONOUT$.txt', 'owner/ConOut$.st', 'CONIN$ .xml',
    'routine.xml.', 'routine.xml ', 'Owner./Logic.xml', 'Owner /Logic.xml',
    'a<b.xml', 'a>b.xml', 'a"b.xml', 'a|b.xml', 'a?b.xml', 'a*b.xml',
  ])('rejects Windows-ambiguous component %j without reading it', async path => {
    const { capturePreviewSnapshot } = await import('../../src/parsers/exploded-preview/inventory');
    const readBytes = vi.fn(async () => xml);
    const snapshot = await capturePreviewSnapshot({ entries: [{ path, sizeBytes: 1 }], readBytes });
    expect(readBytes).not.toHaveBeenCalled();
    expect(snapshot.entries).toEqual([]);
    expect(snapshot.diagnostics).toContainEqual(expect.objectContaining({ code: 'INVALID_PREVIEW_PATH', path }));
  });

  it.each(['.gitattributes', 'Owner With Spaces/Logic.xml', 'COM10.xml', 'LPT10.st', 'CONductor.xml', 'ordinary.name.xml',
    'COM10 .xml', 'some internal spaces.xml'])
    ('accepts ordinary Windows-compatible path %j', async path => {
      const { capturePreviewSnapshot } = await import('../../src/parsers/exploded-preview/inventory');
      const readBytes = vi.fn(async () => xml);
      const snapshot = await capturePreviewSnapshot({ entries: [{ path, sizeBytes: xml.byteLength }], readBytes });
      expect(snapshot.diagnostics).toEqual([]);
      expect(snapshot.readRaw(path)).toEqual(xml);
      expect(readBytes).toHaveBeenCalledExactlyOnceWith(path);
    });

  it.each([
    ['same.xml', 'same.xml'],
    ['Logic.xml', 'logic.XML'],
    ['σ.xml', 'ς.xml'],
    ['a\\b.xml', 'a/b.xml'],
    ['Programs', 'programs/P/Logic.xml'],
  ])('rejects every colliding or file/directory-conflicting entry: %j and %j', async (first, second) => {
    const { capturePreviewSnapshot } = await import('../../src/parsers/exploded-preview/inventory');
    const readBytes = vi.fn(async () => xml);
    const snapshot = await capturePreviewSnapshot({ entries: [first, second].map(path => ({ path, sizeBytes: 1 })), readBytes });
    expect(readBytes).not.toHaveBeenCalled();
    expect(snapshot.entries).toEqual([]);
    expect(snapshot.diagnostics.length).toBeGreaterThan(0);
    expect(snapshot.readRaw(first)).toBeUndefined();
    expect(snapshot.readRaw(second)).toBeUndefined();
  });

  it('validates the complete path inventory before I/O while preserving unrelated safe entries', async () => {
    const { capturePreviewSnapshot } = await import('../../src/parsers/exploded-preview/inventory');
    const readBytes = vi.fn(async (path: string) => {
      expect(path).toBe('safe.xml');
      return xml;
    });
    const entries = ['safe.xml', 'Logic.xml', '../bad.xml', 'logic.xml', 'Owner', 'owner/routine.xml'];
    const first = await capturePreviewSnapshot({ entries: entries.map(path => ({ path, sizeBytes: 1 })), readBytes });
    const second = await capturePreviewSnapshot({ entries: [...entries].reverse().map(path => ({ path, sizeBytes: 1 })), readBytes });
    expect(readBytes).toHaveBeenCalledTimes(2);
    expect(first.entries.map(entry => entry.path)).toEqual(['safe.xml']);
    expect(first.diagnostics).toEqual(second.diagnostics);
    expect(first.readRaw('safe.xml')).toEqual(xml);
  });

  it('identifies failed reads separately from empty files and retains safely captured originals', async () => {
    const { capturePreviewSnapshot } = await import('../../src/parsers/exploded-preview/inventory');
    const readBytes = vi.fn(async (path: string) => {
      if (path === 'failed.xml') throw new Error('Supplier unavailable');
      return path === empty ? new Uint8Array() : xml;
    });
    const snapshot = await capturePreviewSnapshot({ entries: [
      { path: nested, sizeBytes: xml.byteLength }, { path: 'failed.xml', sizeBytes: 12 }, { path: empty, sizeBytes: 0 },
    ], readBytes });
    expect(snapshot.getEntry('failed.xml')).toEqual({ path: 'failed.xml', sizeBytes: 12, state: 'unreadable' });
    expect(snapshot.readRaw('failed.xml')).toBeUndefined();
    expect(snapshot.diagnostics).toContainEqual(expect.objectContaining({ code: 'PREVIEW_READ_FAILED', path: 'failed.xml' }));
    expect(snapshot.getEntry(empty)?.state).toBe('captured');
    expect(snapshot.readRaw(empty)?.byteLength).toBe(0);
    expect(snapshot.readRaw(nested)).toEqual(xml);
  });
});
