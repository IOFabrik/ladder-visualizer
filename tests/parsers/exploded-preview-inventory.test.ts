import { describe, expect, it, vi } from 'vitest';
import { indexExplodedPreview } from '../../src';
import { previewInventory } from '../../src/parsers/exploded-preview/inventory';
import { createPreviewOperation } from '../../src/parsers/exploded-preview/operation';

function check(paths: string[], timeoutMs?: number) {
  const operation = createPreviewOperation({ timeoutMs });
  try {
    const { files, diagnostics } = previewInventory(paths.map(path => ({ path, sizeBytes: 1 })), operation);
    return { entries: [...files.values()], diagnostics };
  }
  finally { operation.dispose(); }
}

describe('preview file paths', () => {
  it('orders entries, uses slashes in public paths and keeps the path that the reader supplied', () => {
    const nested = 'RSLogix5000Content\\Programs\\Main\\Logic.xml';
    const result = check(['z.xml', nested]);
    expect(result.diagnostics).toEqual([]);
    expect(result.entries.map(({ path, supplierPath }) => ({ path, supplierPath }))).toEqual([
      { path: 'RSLogix5000Content/Programs/Main/Logic.xml', supplierPath: nested }, { path: 'z.xml', supplierPath: 'z.xml' },
    ]);
  });

  it('reads each supplied path once, so that a changing getter cannot replace a checked path', () => {
    const operation = createPreviewOperation();
    let accesses = 0;
    const entry = { get path() { return ++accesses === 1 ? 'safe.xml' : '../escape.xml'; }, sizeBytes: 1 };
    const entries = [entry];
    expect([...previewInventory(entries, operation).files.values()]).toEqual([{ path: 'safe.xml', supplierPath: 'safe.xml', sizeBytes: 1 }]);
    expect(previewInventory(entries, operation).files.has('safe.xml')).toBe(true);
    expect(accesses).toBe(1);
    operation.dispose();
  });

  it.each([
    '', '/absolute.xml', '\\absolute.xml', 'C:/absolute.xml', 'C:\\absolute.xml', 'C:relative.xml',
    '//server/share/file.xml', '\\\\server\\share\\file.xml', '../parent.xml', 'a/../b.xml',
    'a\\..\\b.xml', './file.xml', 'a//file.xml', 'a/./file.xml', 'a.xml:stream', 'null\0.xml',
    'NUL.xml', 'CON', 'aux.txt', 'PRN.log', 'COM1.xml', 'COM9', 'LPT1.st', 'LPT9',
    'COM¹.txt', 'com²', 'COM³.xml', 'LPT¹.xml', 'LPT².xml', 'lpt³', 'Owner/NUL.xml',
    'NUL .xml', 'COM1 .txt', 'owner/LPT² .st', 'con .xml', 'PRN  .log',
    'CONIN$', 'CONOUT$', 'conin$.xml', 'CONOUT$.txt', 'owner/ConOut$.st', 'CONIN$ .xml',
    'routine.xml.', 'routine.xml ', 'Owner./Logic.xml', 'Owner /Logic.xml',
    'a<b.xml', 'a>b.xml', 'a"b.xml', 'a|b.xml', 'a?b.xml', 'a*b.xml',
  ])('rejects the unsafe or ambiguous path %j', path => {
    const result = check(['safe.xml', path]);
    expect(result.entries.map(entry => entry.path)).toEqual(['safe.xml']);
    expect(result.diagnostics).toEqual([expect.objectContaining({ code: 'INVALID_PREVIEW_PATH', path })]);
  });

  it.each(['.gitattributes', 'Owner With Spaces/Logic.xml', 'COM10.xml', 'LPT10.st', 'CONductor.xml', 'ordinary.name.xml',
    'COM10 .xml', 'some internal spaces.xml'])('accepts the ordinary path %j', path => {
    expect(check([path])).toMatchObject({ entries: [{ path }], diagnostics: [] });
  });

  it.each([
    ['same.xml', 'same.xml'], ['Logic.xml', 'logic.XML'], ['σ.xml', 'ς.xml'], ['a\\b.xml', 'a/b.xml'], ['Programs', 'programs/P/Logic.xml'],
  ])('rejects both entries when %j and %j collide', (first, second) => {
    const result = check([first, second, 'safe.xml']);
    expect(result.entries.map(entry => entry.path)).toEqual(['safe.xml']);
    const code = first === 'Programs' ? 'PREVIEW_PATH_CONFLICT' : 'PREVIEW_PATH_COLLISION';
    expect(result.diagnostics.map(issue => issue.code)).toEqual([code, code]);
  });

  it.each([false, true])('reports every file that is also a folder (reversed %s)', reverse => {
    const paths = ['a', 'a-0', 'a/b', 'a/b/c', 'a/c', 'a/b-0', 'a/b-0/child', 'other', 'other/routine', 'z-ok.xml'];
    const result = check(reverse ? [...paths].reverse() : paths);
    expect(result.entries.map(entry => entry.path)).toEqual(['a-0', 'z-ok.xml']);
    expect(result.diagnostics.filter(issue => issue.code === 'PREVIEW_PATH_CONFLICT').map(issue => issue.path).sort())
      .toEqual(['a', 'a/b', 'a/b-0', 'a/b-0/child', 'a/b/c', 'a/c', 'other', 'other/routine']);
  });

  it('checks one deeply nested path within a short deadline', () => {
    const path = 'd/'.repeat(15_999) + 'payload.xml';
    expect(check([path], 1000)).toMatchObject({ entries: [{ path }], diagnostics: [] });
  }, 5000);

  it('refuses the whole folder before it reads any file when one path is unsafe', async () => {
    const readBytes = vi.fn(async () => new Uint8Array());
    const index = await indexExplodedPreview({ entries: ['safe.xml', '../escape.xml'].map(path => ({ path, sizeBytes: 1 })), readBytes });
    expect(index).toMatchObject({ available: false, diagnostics: [{ code: 'INVALID_PREVIEW_PATH', path: '../escape.xml' }] });
    expect(readBytes).not.toHaveBeenCalled();
  });
});
