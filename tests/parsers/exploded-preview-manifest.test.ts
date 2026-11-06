import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { capturePreviewSnapshot } from '../../src/parsers/exploded-preview/inventory';
import * as xmlDecoder from '../../src/parsers/l5x/read-xml';

const bytes = (text: string) => new TextEncoder().encode(text);
const sha = (value: Uint8Array) => createHash('sha256').update(value).digest('hex');
const routine = 'RSLogix5000Content/Programs/P/Routines/Logic.xml';
const defaults = () => ({
  '.gitattributes': bytes('* -text\r\n'),
  'RSLogix5000Content/export-options.yaml': bytes('schema_version: 2\nserialization_format: Xml\n'),
  [routine]: bytes('\uFEFF<malformed>\r\n'),
  'RSLogix5000Content/Programs/P/Routines/Empty.st': new Uint8Array(),
});
const manifestFor = (files: Record<string, Uint8Array>) => ({
  schemaVersion: 2,
  source: { path: 'not-present/Original.ACD', sha256: 'a'.repeat(64), sizeBytes: 123 },
  generator: { helperVersion: 'test-generated', vendorRevision: '923a9675', formatVersion: 2,
    configurationSha256: sha(files['RSLogix5000Content/export-options.yaml'] ?? new Uint8Array()) },
  files: Object.entries(files).map(([path, value]) => ({ path, sizeBytes: value.byteLength, sha256: sha(value) })),
});
async function capture(files: Record<string, Uint8Array>, manifest: unknown = manifestFor(files),
  options: { unreadable?: string; reverse?: boolean; advertisedSize?: number; rawManifest?: Uint8Array } = {}) {
  const inventory = { ...files, 'manifest.json': options.rawManifest ?? bytes(JSON.stringify(manifest)) };
  const entries = Object.entries(inventory).map(([path, value]) => ({ path, sizeBytes: options.advertisedSize ?? value.byteLength }));
  const readBytes = vi.fn(async (path: string) => {
    if (path === options.unreadable) throw new Error('Read failed');
    return inventory[path];
  });
  const snapshot = await capturePreviewSnapshot({ entries: options.reverse ? entries.reverse() : entries, readBytes });
  return { snapshot, readBytes };
}
function fixtureFiles(root: string, relative = ''): Record<string, Uint8Array> {
  return Object.fromEntries(readdirSync(join(root, relative), { withFileTypes: true }).flatMap(entry => {
    const path = relative + entry.name;
    return entry.isDirectory() ? Object.entries(fixtureFiles(root, path + '/'))
      : [[path, new Uint8Array(readFileSync(join(root, path)))]];
  }));
}

afterEach(() => vi.restoreAllMocks());

describe('v2 preview manifest inventory integrity', () => {
  it('verifies captured bytes offline including packaging and the real zero-byte digest, without XML decoding', async () => {
    const { verifyPreviewManifest } = await import('../../src/parsers/exploded-preview/inventory');
    const files = defaults();
    const manifest = manifestFor(files);
    expect(manifest.files.find(entry => entry.path.endsWith('Empty.st'))?.sha256)
      .toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
    const { snapshot, readBytes } = await capture(files, manifest);
    const calls = readBytes.mock.calls.length;
    const decode = vi.spyOn(xmlDecoder, 'readXml');
    const result = await verifyPreviewManifest(snapshot);
    expect(result).toMatchObject({ status: 'valid', diagnostics: [], manifest });
    expect(decode).not.toHaveBeenCalled();
    expect(readBytes).toHaveBeenCalledTimes(calls);
    expect(Object.isFrozen(result.manifest)).toBe(true);
    expect(Object.isFrozen(result.manifest?.source)).toBe(true);
    expect(Object.isFrozen(result.manifest?.files[0])).toBe(true);
  });

  it.each(['previous', 'current'])('verifies the authored %s fixture and preserves its source/generator provenance', async side => {
    const { verifyPreviewManifest } = await import('../../src/parsers/exploded-preview/inventory');
    const root = join(__dirname, '../fixtures/exploded-preview/day-of-week', `${side}.preview`);
    const files = fixtureFiles(root);
    const entries = Object.entries(files).map(([path, value]) => ({ path, sizeBytes: value.byteLength }));
    const open = async (reverse: boolean) => verifyPreviewManifest(await capturePreviewSnapshot({
      entries: reverse ? [...entries].reverse() : entries, readBytes: async path => files[path],
    }));
    const first = await open(false);
    expect(first).toEqual(await open(true));
    expect(first.status).toBe('valid');
    expect(first.manifest?.source.path).toBe('synthetic/DayOfWeek.ACD');
    expect(first.manifest?.generator.vendorRevision).toBe('923a9675a53637515c8a5088ff7eed41a9b3eb82');
  });

  it('distinguishes a missing declaration from a safe undeclared observation and preserves available originals', async () => {
    const { verifyPreviewManifest } = await import('../../src/parsers/exploded-preview/inventory');
    const files = defaults();
    const manifest = manifestFor(files);
    const observed = { ...files, 'extra.xml': bytes('<Extra />') };
    delete observed[routine];
    const { snapshot } = await capture(observed, manifest);
    const result = await verifyPreviewManifest(snapshot);
    expect(result.status).toBe('invalid');
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'MISSING_PREVIEW_ENTRY', path: routine }));
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'UNDECLARED_PREVIEW_ENTRY', path: 'extra.xml' }));
    expect(snapshot.readRaw('.gitattributes')).toEqual(files['.gitattributes']);
    expect(snapshot.readRaw('extra.xml')).toEqual(bytes('<Extra />'));
  });

  it('detects a same-size byte change independently of size, and size independently of digest', async () => {
    const { verifyPreviewManifest } = await import('../../src/parsers/exploded-preview/inventory');
    const files = defaults();
    const manifest = manifestFor(files);
    const changed = { ...files, [routine]: new Uint8Array(files[routine]) };
    changed[routine][0] ^= 1;
    const hash = await verifyPreviewManifest((await capture(changed, manifest)).snapshot);
    expect(hash.diagnostics).toMatchObject([{ code: 'PREVIEW_HASH_MISMATCH', path: routine }]);
    manifest.files.find(entry => entry.path === routine)!.sizeBytes += 1;
    const size = await verifyPreviewManifest((await capture(files, manifest)).snapshot);
    expect(size.diagnostics).toMatchObject([{ code: 'PREVIEW_SIZE_MISMATCH', path: routine }]);
    expect((await verifyPreviewManifest((await capture(files, manifestFor(files), { advertisedSize: 0 })).snapshot)).status).toBe('valid');
  });

  it('keeps failed safe reads distinct from missing and zero-byte entries', async () => {
    const { verifyPreviewManifest } = await import('../../src/parsers/exploded-preview/inventory');
    const { snapshot } = await capture(defaults(), undefined, { unreadable: routine });
    const result = await verifyPreviewManifest(snapshot);
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'UNREADABLE_PREVIEW_ENTRY', path: routine }));
    expect(result.diagnostics.some(item => item.code === 'MISSING_PREVIEW_ENTRY')).toBe(false);
    expect(snapshot.readRaw('RSLogix5000Content/Programs/P/Routines/Empty.st')).toEqual(new Uint8Array());
  });

  it.each([
    ['malformed JSON', bytes('{bad'), 'INVALID_PREVIEW_MANIFEST'],
    ['invalid UTF-8', new Uint8Array([0xff]), 'INVALID_PREVIEW_MANIFEST'],
    ['null', bytes('null'), 'INVALID_PREVIEW_MANIFEST'],
    ['schema 1', bytes('{"schemaVersion":1}'), 'UNSUPPORTED_PREVIEW_MANIFEST_SCHEMA'],
    ['schema string', bytes('{"schemaVersion":"2"}'), 'UNSUPPORTED_PREVIEW_MANIFEST_SCHEMA'],
    ['missing fields', bytes('{"schemaVersion":2,"files":[]}'), 'INVALID_PREVIEW_MANIFEST'],
  ])('reports %s while retaining readable payloads', async (_label, rawManifest, code) => {
    const { verifyPreviewManifest } = await import('../../src/parsers/exploded-preview/inventory');
    const { snapshot } = await capture(defaults(), undefined, { rawManifest });
    expect((await verifyPreviewManifest(snapshot)).diagnostics).toContainEqual(expect.objectContaining({ code, path: 'manifest.json' }));
    expect(snapshot.readRaw(routine)).toEqual(defaults()[routine]);
  });

  it('distinguishes a missing manifest from an unreadable manifest', async () => {
    const { verifyPreviewManifest } = await import('../../src/parsers/exploded-preview/inventory');
    const files = defaults();
    const missing = await capturePreviewSnapshot({ entries: [{ path: routine, sizeBytes: files[routine].byteLength }],
      readBytes: async () => files[routine] });
    expect((await verifyPreviewManifest(missing)).diagnostics).toContainEqual(expect.objectContaining({ code: 'MISSING_PREVIEW_MANIFEST' }));
    const unreadable = (await capture(files, undefined, { unreadable: 'manifest.json' })).snapshot;
    expect((await verifyPreviewManifest(unreadable)).diagnostics).toContainEqual(expect.objectContaining({ code: 'UNREADABLE_PREVIEW_MANIFEST' }));
    expect(unreadable.readRaw(routine)).toEqual(files[routine]);
  });

  it.each([-1, 1.5, Number.MAX_SAFE_INTEGER + 1, null, '12'])('rejects invalid declared size %j', async sizeBytes => {
    const { verifyPreviewManifest } = await import('../../src/parsers/exploded-preview/inventory');
    const manifest = manifestFor(defaults());
    const invalid = { ...manifest, files: [{ ...manifest.files[0], sizeBytes }] };
    const result = await verifyPreviewManifest((await capture(defaults(), invalid)).snapshot);
    expect(result.status).toBe('invalid');
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'INVALID_MANIFEST_ENTRY', path: '.gitattributes' }));
  });

  it.each(['abc', 'g'.repeat(64), 123, null])('rejects invalid SHA-256 %j', async sha256 => {
    const { verifyPreviewManifest } = await import('../../src/parsers/exploded-preview/inventory');
    const manifest = manifestFor(defaults());
    const invalid = { ...manifest, files: [{ ...manifest.files[0], sha256 }] };
    expect((await verifyPreviewManifest((await capture(defaults(), invalid)).snapshot)).diagnostics)
      .toContainEqual(expect.objectContaining({ code: 'INVALID_MANIFEST_ENTRY', path: '.gitattributes' }));
  });

  it.each(['../escape.xml', 'C:relative.xml', 'a.xml:stream', 'NUL .xml'])('rejects unsafe declared path %j independently of observed paths', async path => {
    const { verifyPreviewManifest } = await import('../../src/parsers/exploded-preview/inventory');
    const files = defaults();
    const manifest = manifestFor(files);
    manifest.files.push({ path, sizeBytes: 0, sha256: sha(new Uint8Array()) });
    const { snapshot, readBytes } = await capture({ ...files, [path]: new Uint8Array() }, manifest);
    expect((await verifyPreviewManifest(snapshot)).diagnostics).toContainEqual(expect.objectContaining({ code: 'INVALID_PREVIEW_PATH', path }));
    expect(readBytes.mock.calls.some(call => call[0] === path)).toBe(false);
    expect(snapshot.readRaw(routine)).toEqual(files[routine]);
  });

  it.each([
    ['Logic.xml', 'Logic.xml', 'PREVIEW_PATH_COLLISION'],
    ['Logic.xml', 'logic.XML', 'PREVIEW_PATH_COLLISION'],
    ['σ.xml', 'ς.xml', 'PREVIEW_PATH_COLLISION'],
    ['Owner', 'owner/Logic.xml', 'PREVIEW_PATH_CONFLICT'],
  ])('checks declared ambiguity independently: %j and %j', async (first, second, code) => {
    const { verifyPreviewManifest } = await import('../../src/parsers/exploded-preview/inventory');
    const manifest = manifestFor(defaults());
    manifest.files.push(...[first, second].map(path => ({ path, sizeBytes: 0, sha256: sha(new Uint8Array()) })));
    const result = await verifyPreviewManifest((await capture(defaults(), manifest)).snapshot);
    expect(result.status).toBe('invalid');
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code, path: first }));
  });

  it('does not let a manifest declare itself as payload or require source ACD/signature verification', async () => {
    const { verifyPreviewManifest } = await import('../../src/parsers/exploded-preview/inventory');
    const files = defaults();
    const manifest = manifestFor(files);
    manifest.source = { ...manifest.source, path: 'elsewhere/Other.ACD', sha256: 'b'.repeat(64) };
    manifest.generator.helperVersion = 'metadata-only-change';
    expect((await verifyPreviewManifest((await capture(files, manifest)).snapshot)).status).toBe('valid');
    manifest.files.push({ path: 'manifest.json', sizeBytes: 0, sha256: sha(new Uint8Array()) });
    expect((await verifyPreviewManifest((await capture(files, manifest)).snapshot)).diagnostics)
      .toContainEqual(expect.objectContaining({ code: 'INVALID_MANIFEST_ENTRY', path: 'manifest.json' }));
  });
});
