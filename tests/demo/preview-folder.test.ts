import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { previewFolderSource } from '../../demo/preview-folder';
import { openExplodedPreview } from '../../src';

const encode = (text: string) => new TextEncoder().encode(text);
function selected(path: string, bytes: Uint8Array = encode('')) {
  const file = new File([new Uint8Array(bytes)], path.slice(path.lastIndexOf('/') + 1));
  Object.defineProperty(file, 'webkitRelativePath', { value: path });
  const read = vi.spyOn(file, 'arrayBuffer');
  return { file, read };
}

describe('selected preview folder adapter', () => {
  it('strips exactly one chosen-folder component and lazily preserves original nested bytes and zero-byte files', async () => {
    const xmlBytes = encode('\uFEFF<Routine Name="Logic">\r\n  <RLLContent/>\r\n</Routine>\r\n');
    const xml = selected('Fixture.preview/RSLogix5000Content/Programs/P/Routines/Logic.xml', xmlBytes);
    const empty = selected('Fixture.preview/RSLogix5000Content/Programs/P/Routines/Logic.st');
    const result = previewFolderSource([xml.file, empty.file]);
    expect(result.name).toBe('Fixture.preview');
    expect(result.source.entries).toEqual([
      { path: 'RSLogix5000Content/Programs/P/Routines/Logic.xml', sizeBytes: xmlBytes.byteLength },
      { path: 'RSLogix5000Content/Programs/P/Routines/Logic.st', sizeBytes: 0 },
    ]);
    expect(xml.read).not.toHaveBeenCalled();
    expect(empty.read).not.toHaveBeenCalled();
    expect(await result.source.readBytes(result.source.entries[0].path)).toEqual(xmlBytes);
    expect(await result.source.readBytes(result.source.entries[1].path)).toEqual(new Uint8Array());
    expect(xml.read).toHaveBeenCalledTimes(1);
    expect(empty.read).toHaveBeenCalledTimes(1);
  });

  it('captures file selection ownership synchronously and lets each opener read every file once', async () => {
    const fixture = new URL('../fixtures/exploded-preview/day-of-week/current.preview/', import.meta.url);
    const manifest = new Uint8Array(readFileSync(new URL('manifest.json', fixture)));
    const listed = JSON.parse(new TextDecoder().decode(manifest)).files as Array<{ path: string }>;
    const chosen = [selected('Chosen.preview/manifest.json', manifest), ...listed.map(entry =>
      selected(`Chosen.preview/${entry.path}`, new Uint8Array(readFileSync(new URL(entry.path, fixture)))))];
    const callerFiles = chosen.map(item => item.file);
    const { source } = previewFolderSource(callerFiles);
    callerFiles.reverse();
    callerFiles.splice(0, callerFiles.length, selected('Other.preview/unrelated.xml', encode('unrelated')).file);
    expect(chosen.every(item => item.read.mock.calls.length === 0)).toBe(true);
    const first = await openExplodedPreview(source);
    expect(first.parseResult.success).toBe(true);
    expect(first.readRaw('manifest.json')).toEqual(manifest);
    for (const item of chosen) expect(item.read).toHaveBeenCalledTimes(1);
    const second = await openExplodedPreview(source);
    expect(second.parseResult.success).toBe(true);
    for (const item of chosen) expect(item.read).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['empty selection', []],
    ['missing relative path', ['']],
    ['no chosen-folder prefix', ['manifest.json']],
    ['empty root component', ['/manifest.json']],
    ['empty remaining path', ['Chosen.preview/']],
    ['different chosen roots', ['First.preview/manifest.json', 'Second.preview/RSLogix5000Content/Root.xml']],
    ['case-inconsistent chosen roots', ['Chosen.preview/manifest.json', 'chosen.preview/RSLogix5000Content/Root.xml']],
  ] as const)('rejects %s without reading any file', (_label, paths) => {
    const chosen = paths.map(path => selected(path));
    expect(() => previewFolderSource(chosen.map(item => item.file))).toThrow(/folder|relative|selection/i);
    for (const item of chosen) expect(item.read).not.toHaveBeenCalled();
  });

  it('preserves duplicate and unsafe remaining paths for public snapshot validation before their suppliers run', async () => {
    const first = selected('Chosen.preview/repeated.xml', encode('first'));
    const second = selected('Chosen.preview/repeated.xml', encode('second'));
    const traversal = selected('Chosen.preview/../escape.xml', encode('escape'));
    const windowsTraversal = selected('Chosen.preview/nested\\..\\escape.xml', encode('escape'));
    const safe = selected('Chosen.preview/safe.xml', encode('safe'));
    const { source } = previewFolderSource([first.file, second.file, traversal.file, windowsTraversal.file, safe.file]);
    expect(source.entries.map(entry => entry.path)).toEqual([
      'repeated.xml', 'repeated.xml', '../escape.xml', 'nested\\..\\escape.xml', 'safe.xml',
    ]);
    const revision = await openExplodedPreview(source);
    expect(revision.parseResult.success).toBe(false);
    expect(revision.diagnostics).toEqual(expect.arrayContaining([
      expect.objectContaining({ code: 'PREVIEW_PATH_COLLISION', path: 'repeated.xml' }),
      expect.objectContaining({ code: 'INVALID_PREVIEW_PATH', path: '../escape.xml' }),
      expect.objectContaining({ code: 'INVALID_PREVIEW_PATH', path: 'nested\\..\\escape.xml' }),
    ]));
    for (const item of [first, second, traversal, windowsTraversal]) expect(item.read).not.toHaveBeenCalled();
    expect(safe.read).toHaveBeenCalledTimes(1);
    expect(revision.readRaw('safe.xml')).toEqual(encode('safe'));
  });

  it('leaves cancellation ownership with the public opener before any browser reads', async () => {
    const item = selected('Chosen.preview/manifest.json', encode('{}'));
    const { source } = previewFolderSource([item.file]);
    const controller = new AbortController();
    controller.abort();
    const revision = await openExplodedPreview(source, { signal: controller.signal });
    expect(revision.parseResult.success).toBe(false);
    expect(item.read).not.toHaveBeenCalled();
  });

  it('does not fabricate bytes for an unselected supplier path', async () => {
    const item = selected('Chosen.preview/manifest.json', encode('{}'));
    const { source } = previewFolderSource([item.file]);
    await expect(source.readBytes('unknown.xml')).rejects.toThrow();
    expect(item.read).not.toHaveBeenCalled();
  });
});
