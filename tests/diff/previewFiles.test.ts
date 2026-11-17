import { createHash } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { capturePreviewSnapshot, verifyPreviewManifest } from '../../src/parsers/exploded-preview/inventory';
import { diffPreviewFiles, type PreviewFileRevision } from '../../src/diff/diffPreviewFiles';
import * as decoder from '../../src/parsers/l5x/read-xml';
import * as publicApi from '../../src';

const root = 'RSLogix5000Content', skeleton = `${root}/${root}.xml`, options = `${root}/export-options.yaml`;
const tag = `${root}/Tags/Tag.xml`, added = `${root}/Tags/Added.xml`, removed = `${root}/Tags/Removed.xml`;
const st = `${root}/Programs/P/Routines/Logic.st`;
const encode = (text: string) => new TextEncoder().encode(text);
const hash = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
type Files = Record<string, Uint8Array>;
function pack(files: Files, edit: (manifest: any) => void = () => {}) {
  const entries = Object.fromEntries(Object.entries(files).filter(([path]) => path !== 'manifest.json'));
  const manifest = { schemaVersion: 2, source: { path: 'fixture.ACD', sha256: 'a'.repeat(64), sizeBytes: 123 },
    generator: { helperVersion: 'test', vendorRevision: '923a9675a53637515c8a5088ff7eed41a9b3eb82', formatVersion: 2,
      configurationSha256: hash(entries[options] ?? new Uint8Array()) },
    files: Object.entries(entries).map(([path, bytes]) => ({ path, sizeBytes: bytes.byteLength, sha256: hash(bytes) })) };
  edit(manifest);
  return { ...entries, 'manifest.json': encode(JSON.stringify(manifest)) };
}
const base = (extra: Files = {}) => pack({ '.gitattributes': encode('* text eol=crlf\n'),
  [options]: encode('schema_version: 2\nserialization_format: Xml\nxml_attribute_per_line: false\nomit_export_date: true\nunsafe_skip_dependency_check: false\n'),
  [skeleton]: encode('<RSLogix5000Content>\n<Controller/>\n</RSLogix5000Content>\n'), [tag]: encode('<Tag Name="Tag"/>'), ...extra });
async function revision(files: Files, settings: { reverse?: boolean; unreadable?: string; sizeHint?: number } = {}) {
  const entries = Object.entries(files).map(([path, bytes]) => ({ path, sizeBytes: settings.sizeHint ?? bytes.byteLength }));
  const readBytes = vi.fn(async (path: string) => {
    if (path === settings.unreadable) throw new Error('read failed');
    return files[path];
  });
  const snapshot = await capturePreviewSnapshot({ entries: settings.reverse ? entries.reverse() : entries, readBytes });
  try {
    const integrity = await verifyPreviewManifest(snapshot);
    return { entries: snapshot.entries, readRaw: snapshot.readRaw, integrity, readBytes };
  } finally { snapshot.operation.dispose(); }
}

describe('public byte comparison of captured preview originals', () => {
  it('compares identical bytes independently of enumeration through the public export without XML decoding', async () => {
    const files = base({ [st]: new Uint8Array() }), previous = await revision(files), current = await revision(files, { reverse: true });
    const parse = vi.spyOn(decoder, 'readXml');
    try {
      const result = diffPreviewFiles(previous, current);
      expect(result.projectFiles).toEqual([]); expect(result.metadataFiles).toEqual([]);
      expect(result.unavailable).toEqual([]); expect(result.diagnostics).toEqual([]);
      expect(result.source).toEqual({ status: 'identical', fidelity: 'bytes' });
      expect(parse).not.toHaveBeenCalled();
      expect(result.previous).toBe(previous); expect(result.current).toBe(current);
      expect(publicApi.diffPreviewFiles).toBe(diffPreviewFiles);
    } finally { parse.mockRestore(); }
  });

  it.each(['CRLF', 'BOM', 'invalid UTF-8'])('retains a %s project byte edit and the refreshed manifest digest', async style => {
    const oldFiles = base(), before = oldFiles[skeleton];
    const changed = style === 'CRLF' ? encode(new TextDecoder().decode(before).replaceAll('\n', '\r\n'))
      : style === 'BOM' ? new Uint8Array([0xef, 0xbb, 0xbf, ...before]) : new Uint8Array([0xff, ...before]);
    const newFiles = pack({ ...oldFiles, [skeleton]: changed });
    const result = diffPreviewFiles(await revision(oldFiles), await revision(newFiles));
    expect(result.projectFiles).toEqual([expect.objectContaining({ path: skeleton, kind: 'modified',
      previous: { state: 'captured', sizeBytes: before.byteLength }, current: { state: 'captured', sizeBytes: changed.byteLength } })]);
    expect(result.metadataFiles.map(file => [file.path, file.kind])).toEqual([['manifest.json', 'modified']]);
    expect(result.source).toEqual({ status: 'different', fidelity: 'bytes' });
    expect(result.unavailable).toEqual([]);
    const manifest = JSON.parse(new TextDecoder().decode(result.current.readRaw('manifest.json')));
    expect(manifest.files.find((file: { path: string }) => file.path === skeleton).sha256).toBe(hash(changed));
    expect(result.previous.readRaw(skeleton)).toEqual(before); expect(result.current.readRaw(skeleton)).toEqual(changed);
  });

  it.each(['source provenance', 'generator provenance', 'JSON spelling'])('groups %s changes only as packaging bytes', async change => {
    const oldFiles = base(), newFiles = pack(oldFiles, manifest => {
      if (change === 'source provenance') { manifest.source.path = 'other.ACD'; manifest.source.sha256 = 'b'.repeat(64); }
      if (change === 'generator provenance') manifest.generator.helperVersion = 'another-generator';
    });
    if (change === 'JSON spelling') newFiles['manifest.json'] = encode(JSON.stringify(Object.fromEntries(
      Object.entries(JSON.parse(new TextDecoder().decode(oldFiles['manifest.json']))).reverse()), null, 2));
    const result = diffPreviewFiles(await revision(oldFiles), await revision(newFiles));
    expect(result.projectFiles).toEqual([]);
    expect(result.metadataFiles.map(file => [file.path, file.kind])).toEqual([['manifest.json', 'modified']]);
    expect(result.source.status).toBe('different'); expect(result.unavailable).toEqual([]);
  });

  it.each([options, '.gitattributes'])('groups supported %s byte formatting as metadata', async path => {
    const files = base(), changed = encode(`# comment\r\n${new TextDecoder().decode(files[path]).replaceAll('\n', '\r\n')}`);
    const result = diffPreviewFiles(await revision(files), await revision(pack({ ...files, [path]: changed })));
    expect(result.projectFiles).toEqual([]);
    expect(result.metadataFiles.map(file => file.path)).toEqual([path, 'manifest.json'].sort());
    expect(result.metadataFiles.every(file => file.kind === 'modified')).toBe(true);
    expect(result.current.readRaw(path)).toEqual(changed);
  });

  it('classifies directional additions/removals with trustworthy absence and each side original', async () => {
    const oldBytes = encode('<Tag Name="Removed"/>'), newBytes = encode('<Tag Name="Added"/>');
    const previous = await revision(base({ [removed]: oldBytes })), current = await revision(base({ [added]: newBytes }));
    const result = diffPreviewFiles(previous, current);
    expect(result.projectFiles).toEqual([
      { path: added, kind: 'added', previous: { state: 'absent' }, current: { state: 'captured', sizeBytes: newBytes.byteLength } },
      { path: removed, kind: 'removed', previous: { state: 'captured', sizeBytes: oldBytes.byteLength }, current: { state: 'absent' } },
    ]);
    expect(result.previous.readRaw(removed)).toEqual(oldBytes); expect(result.current.readRaw(removed)).toBeUndefined();
    expect(result.current.readRaw(added)).toEqual(newBytes); expect(result.previous.readRaw(added)).toBeUndefined();
    const reversed = diffPreviewFiles(current, previous);
    expect(reversed.projectFiles.map(file => [file.path, file.kind])).toEqual([[added, 'removed'], [removed, 'added']]);
  });

  it('keeps case-sensitive cross-revision membership and optional .gitattributes membership', async () => {
    const files = base(), renamed = { ...files, [`${root}/Tags/tag.xml`]: files[tag] }; delete renamed[tag];
    const result = diffPreviewFiles(await revision(files), await revision(pack(renamed)));
    expect(result.projectFiles.map(file => [file.path, file.kind])).toEqual([[tag, 'removed'], [`${root}/Tags/tag.xml`, 'added']]);
    const without = { ...files }; delete without['.gitattributes'];
    const optional = diffPreviewFiles(await revision(pack(without)), await revision(files));
    expect(optional.metadataFiles).toContainEqual(expect.objectContaining({ path: '.gitattributes', kind: 'added', previous: { state: 'absent' } }));
    expect(diffPreviewFiles(optional.current, optional.previous).metadataFiles).toContainEqual(expect.objectContaining({ path: '.gitattributes', kind: 'removed' }));
  });

  it.each(['unreadable', 'missing'])('reports an expected %s entry instead of deleting it, including backslash manifest paths', async state => {
    const files = base({ [st]: new Uint8Array() });
    const damaged = { ...pack(files, manifest => { manifest.files.find((file: { path: string }) => file.path === st).path = st.replaceAll('/', '\\'); }) };
    if (state === 'missing') delete damaged[st];
    const previous = await revision(files), current = await revision(damaged, state === 'unreadable' ? { unreadable: st } : {});
    const result = diffPreviewFiles(previous, current);
    expect(result.projectFiles).toEqual([]);
    expect(result.unavailable).toContainEqual({ path: st, previous: { state: 'captured', sizeBytes: 0 }, current: { state } });
    expect(result.source.status).toBe('unavailable');
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ path: st, revision: 'current',
      code: state === 'missing' ? 'MISSING_PREVIEW_ENTRY' : 'UNREADABLE_PREVIEW_ENTRY' }));
    expect(result.previous.readRaw(st)).toEqual(new Uint8Array()); expect(result.current.readRaw(st)).toBeUndefined();
    expect(result.current.readRaw(tag)).toEqual(files[tag]);
  });

  it('compares actual bytes despite a stale digest while exposing unverified inventory evidence', async () => {
    const files = base(), stale = { ...files, [tag]: encode('<Tag Name="Tab"/>') };
    expect(stale[tag].byteLength).toBe(files[tag].byteLength);
    const result = diffPreviewFiles(await revision(files), await revision(stale));
    expect(result.projectFiles.map(file => [file.path, file.kind])).toEqual([[tag, 'modified']]);
    expect(result.metadataFiles).toEqual([]);
    expect(result.unavailable).toContainEqual({ path: tag, previous: { state: 'captured', sizeBytes: files[tag].byteLength },
      current: { state: 'captured', sizeBytes: stale[tag].byteLength } });
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ revision: 'current', path: tag, code: 'PREVIEW_HASH_MISMATCH' }));
    expect(result.source.status).toBe('unavailable');
    expect(result.current.readRaw(tag)).toEqual(stale[tag]);
  });

  it('uses captured sizes and bytes rather than dishonest advertised or declared evidence', async () => {
    const files = base(), stale = { ...files, [tag]: encode('<Tag Name="Tag">more original bytes</Tag>') };
    const current = await revision(stale, { sizeHint: 0 }), result = diffPreviewFiles(await revision(files), current);
    expect(current.entries.find(entry => entry.path === tag)?.sizeBytes).toBe(0);
    expect(result.projectFiles).toEqual([expect.objectContaining({ path: tag, kind: 'modified',
      current: { state: 'captured', sizeBytes: stale[tag].byteLength } })]);
    expect(result.metadataFiles).toEqual([]);
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ path: tag, revision: 'current', code: 'PREVIEW_SIZE_MISMATCH' }));
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ path: tag, revision: 'current', code: 'PREVIEW_HASH_MISMATCH' }));
    expect(result.current.readRaw(tag)).toEqual(stale[tag]);
  });

  it.each(['malformed', 'missing', 'unrelated mismatch'])('does not infer absence from an inventory with %s manifest evidence', async reason => {
    const files = base(), oldFiles = { ...files };
    if (reason === 'malformed') oldFiles['manifest.json'] = encode('{broken');
    else if (reason === 'missing') delete oldFiles['manifest.json'];
    else oldFiles[options] = encode('actual bytes contradict the inventory');
    const previous = await revision(oldFiles), current = await revision(base({ [added]: encode('<Added/>') }));
    const result = diffPreviewFiles(previous, current);
    expect(result.projectFiles.some(file => file.path === added)).toBe(false);
    expect(result.unavailable).toContainEqual({ path: added, previous: { state: 'unknown' }, current: { state: 'captured', sizeBytes: 8 } });
    const reversed = diffPreviewFiles(current, previous);
    expect(reversed.projectFiles.some(file => file.path === added)).toBe(false);
    expect(reversed.unavailable).toContainEqual({ path: added, previous: { state: 'captured', sizeBytes: 8 }, current: { state: 'unknown' } });
    expect(result.source.status).toBe('unavailable');
  });

  it('retains safe undeclared and unsupported observations without interpreting XML or trusting claims', async () => {
    const path = `${root}/Future/unknown.xml`, oldFiles = base(), currentFiles = { ...oldFiles, [path]: new Uint8Array([0xff]) };
    const current = await revision(currentFiles), result = diffPreviewFiles(await revision(oldFiles), current);
    expect(result.projectFiles).toContainEqual({ path, kind: 'added', previous: { state: 'absent' }, current: { state: 'captured', sizeBytes: 1 } });
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ path, revision: 'current', code: 'UNDECLARED_PREVIEW_ENTRY' }));
    expect(result.current.readRaw(path)).toEqual(new Uint8Array([0xff]));
  });

  it('uses fresh snapshot-owned originals, preserves inputs and deterministic result/evidence order', async () => {
    const oldFiles = base({ [removed]: encode('<Removed/>') }), newFiles = base({ [added]: encode('<Added/>') });
    const previous = await revision(oldFiles), current = await revision(newFiles), input = JSON.stringify([previous.entries, current.entries, previous.integrity, current.integrity]);
    const result = diffPreviewFiles(previous, current), original = previous.readRaw(removed)!;
    oldFiles[removed].fill(0); original.fill(1);
    expect(new TextDecoder().decode(result.previous.readRaw(removed))).toBe('<Removed/>');
    expect(JSON.stringify([previous.entries, current.entries, previous.integrity, current.integrity])).toBe(input);
    const again = diffPreviewFiles(previous, current);
    expect(again.projectFiles).toEqual(result.projectFiles); expect(again.metadataFiles).toEqual(result.metadataFiles);
    expect(previous.readBytes).toHaveBeenCalledTimes(previous.entries.length);
    expect(current.readBytes).toHaveBeenCalledTimes(current.entries.length);
    expect(Object.isFrozen(result.projectFiles)).toBe(true); expect(Object.isFrozen(result.projectFiles[0])).toBe(true);
    expect(Object.isFrozen(result.projectFiles[0].previous)).toBe(true);
    const compatible: PreviewFileRevision = current; expect(compatible).toBe(current);
  });
});
