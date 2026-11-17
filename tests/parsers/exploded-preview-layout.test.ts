import { createHash } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { capturePreviewSnapshot, verifyPreviewManifest } from '../../src/parsers/exploded-preview/inventory';
import { createPreviewOperation } from '../../src/parsers/exploded-preview/operation';
import * as xmlDecoder from '../../src/parsers/l5x/read-xml';

const root = 'RSLogix5000Content';
const optionsPath = `${root}/export-options.yaml`;
const profile = 'schema_version: 2\nserialization_format: Xml\nxml_attribute_per_line: false\nomit_export_date: true\nunsafe_skip_dependency_check: false\n';
const bytes = (value: string) => new TextEncoder().encode(value);
const hash = (value: Uint8Array) => createHash('sha256').update(value).digest('hex');
const files = () => ({
  '.gitattributes': bytes('* -text\n'),
  [optionsPath]: bytes(profile),
  [`${root}/RSLogix5000Content.xml`]: bytes('<RSLogix5000Content SoftwareRevision="99.00"><Controller MajorRev="1" /></RSLogix5000Content>'),
  [`${root}/DataTypes/A.xml`]: bytes('<FutureType />'),
  [`${root}/Modules/Local.xml`]: bytes('<Module />'),
  [`${root}/AddOnInstructionDefinitions/A/A.xml`]: bytes('<EncodedData EncodedType="AddOnInstructionDefinition">opaque</EncodedData>'),
  [`${root}/AddOnInstructionDefinitions/A/Routines/Logic.xml`]: bytes('<Routine />'),
  [`${root}/AddOnInstructionDefinitions/A/Routines/Logic.Original.st`]: bytes(''),
  [`${root}/AlarmDefinitions/Alarm.xml`]: bytes('<AlarmDefinition><Member Name="Example" /></AlarmDefinition>'),
  [`${root}/Tags/Root.xml`]: bytes('<Tag />'),
  [`${root}/Programs/ProgramDir/ProgramDir.xml`]: bytes('<Program Name="DifferentSemanticName" />'),
  [`${root}/Programs/ProgramDir/Tags/Local.xml`]: bytes('<Tag />'),
  [`${root}/Programs/ProgramDir/Routines/Main.xml`]: bytes('<Routine />'),
  [`${root}/Programs/ProgramDir/Routines/Text.Pending.st`]: bytes('value := 1;\n'),
  [`${root}/Tasks/Main.xml`]: bytes('<Task />'),
  [`${root}/Trends/Trend.xml`]: bytes('<Trend />'),
  [`${root}/DataLogs/Log.xml`]: bytes('<DataLog><Future Preserved="yes" /></DataLog>'),
});
function withManifest(payloads: Record<string, Uint8Array>) {
  return { ...payloads, 'manifest.json': bytes(JSON.stringify({ schemaVersion: 2,
    source: { path: 'missing/Source.ACD', sha256: '0'.repeat(64), sizeBytes: 0 },
    generator: { helperVersion: 'test', vendorRevision: '923a9675', formatVersion: 2,
      configurationSha256: hash(payloads[optionsPath] ?? new Uint8Array()) },
    files: Object.entries(payloads).map(([path, value]) => ({ path, sizeBytes: value.byteLength, sha256: hash(value) })),
  })) };
}
async function snapshot(payloads: Record<string, Uint8Array>, reverse = false, unreadable?: string) {
  const observed = withManifest(payloads);
  const entries = Object.entries(observed).map(([path, value]) => ({ path, sizeBytes: value.byteLength }));
  return capturePreviewSnapshot({ entries: reverse ? entries.reverse() : entries, readBytes: async path => {
    if (path === unreadable) throw new Error('Unavailable');
    return observed[path];
  } });
}

afterEach(() => vi.restoreAllMocks());

describe('v2 physical preview layout and scalar options profile', () => {
  it('classifies every entry once from one nine-collection map without decoding project XML', async () => {
    const { classifyPreviewLayout, V2_LAYOUT } = await import('../../src/parsers/exploded-preview/v2/layout');
    const payloads = files();
    const first = await snapshot(payloads);
    const decode = vi.spyOn(xmlDecoder, 'readXml');
    const before = first.operation.usage;
    const result = classifyPreviewLayout(first);
    expect(result.available).toBe(true);
    expect(result.diagnostics).toEqual([]);
    expect(result.options).toEqual({ schemaVersion: 2, serializationFormat: 'Xml', xmlAttributePerLine: false,
      omitExportDate: true, unsafeSkipDependencyCheck: false });
    expect(Object.keys(V2_LAYOUT.collections).sort()).toEqual([
      'AddOnInstructionDefinitions', 'AlarmDefinitions', 'DataLogs', 'DataTypes', 'Modules', 'Programs', 'Tags', 'Tasks', 'Trends',
    ]);
    expect(result.entries.map(entry => entry.path)).toEqual(first.entries.map(entry => entry.path));
    expect(new Set(result.entries.map(entry => entry.path)).size).toBe(first.entries.length);
    expect(result.entries.filter(entry => entry.role === 'collection')).toHaveLength(8);
    expect(result.entries.filter(entry => entry.role === 'descriptor')).toHaveLength(2);
    expect(result.entries.filter(entry => entry.role === 'routine')).toHaveLength(2);
    expect(result.entries.filter(entry => entry.role === 'structured-text')).toHaveLength(2);
    expect(result.entries.find(entry => entry.path.endsWith('/ProgramDir/Tags/Local.xml'))).toMatchObject({
      role: 'collection', collection: 'Tags', owner: { kind: 'program', directory: `${root}/Programs/ProgramDir` },
    });
    expect(result.entries.find(entry => entry.path.endsWith('/A/A.xml'))).toMatchObject({ role: 'descriptor',
      collection: 'AddOnInstructionDefinitions', owner: { kind: 'aoi', directory: `${root}/AddOnInstructionDefinitions/A` } });
    expect(result.entries.find(entry => entry.path.endsWith('/Logic.Original.st'))).toMatchObject({ role: 'structured-text', collection: 'Routines' });
    expect(result.entries.find(entry => entry.path === 'manifest.json')?.role).toBe('manifest');
    expect(result.entries.find(entry => entry.path === '.gitattributes')?.role).toBe('attributes');
    expect(result.entries.find(entry => entry.path === optionsPath)?.role).toBe('options');
    expect(result.entries.find(entry => entry.path === `${root}/RSLogix5000Content.xml`)?.role).toBe('skeleton');
    expect(result).toEqual(classifyPreviewLayout(await snapshot(payloads, true)));
    expect(first.operation.usage).toEqual(before);
    expect(decode).not.toHaveBeenCalled();
    expect(Object.isFrozen(result.entries[0])).toBe(true);
  });

  it.each([
    [`${root}/FutureDirectory/X.xml`, 'UNSUPPORTED_PREVIEW_DIRECTORY', `${root}/FutureDirectory`],
    [`${root}/DataTypes/Nested/X.xml`, 'UNSUPPORTED_PREVIEW_ROUTE', `${root}/DataTypes/Nested`],
    [`${root}/Programs/P/FutureChild/X.xml`, 'UNSUPPORTED_PREVIEW_DIRECTORY', `${root}/Programs/P/FutureChild`],
    [`${root}/Programs/P/Routines/Nested/X.xml`, 'UNSUPPORTED_PREVIEW_ROUTE', `${root}/Programs/P/Routines/Nested`],
    [`${root}/AddOnInstructionDefinitions/A/Tags/T.xml`, 'UNSUPPORTED_PREVIEW_DIRECTORY', `${root}/AddOnInstructionDefinitions/A/Tags`],
    [`${root}/Programs/P.xml`, 'UNSUPPORTED_PREVIEW_ROUTE', `${root}/Programs`],
    [`${root}/Programs/P/NotDescriptor.st`, 'UNSUPPORTED_PREVIEW_ROUTE', `${root}/Programs/P`],
    [`${root}/Tags/X.st`, 'UNSUPPORTED_PREVIEW_ROUTE', `${root}/Tags`],
  ])('keeps valid inventory and raw access while rejecting physical route %s', async (path, code, directory) => {
    const { classifyPreviewLayout } = await import('../../src/parsers/exploded-preview/v2/layout');
    const captured = await snapshot({ ...files(), [path]: bytes('<Unknown />') });
    expect((await verifyPreviewManifest(captured)).status).toBe('valid');
    const result = classifyPreviewLayout(captured);
    expect(result.available).toBe(true);
    expect(result.entries.find(entry => entry.path === `${root}/RSLogix5000Content.xml`)?.role).toBe('skeleton');
    expect(result.entries.find(entry => entry.path === `${root}/DataTypes/A.xml`)).toMatchObject({ role: 'collection', collection: 'DataTypes' });
    expect(result.options?.serializationFormat).toBe('Xml');
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code, path, directory }));
    expect(result.entries.find(entry => entry.path === path)?.role).toBe('unsupported');
    expect(captured.readRaw(path)).toEqual(bytes('<Unknown />'));
  });

  it.each([
    profile.replace('schema_version: 2\n', ''),
    profile.replace('schema_version: 2', 'schema_version: 1'),
    profile.replace('schema_version: 2', 'schema_version: 99'),
  ])('gets unsupported layout version from options rather than manifest or controller revisions', async text => {
    const { classifyPreviewLayout } = await import('../../src/parsers/exploded-preview/v2/layout');
    const captured = await snapshot({ ...files(), [optionsPath]: bytes(text) });
    expect((await verifyPreviewManifest(captured)).status).toBe('valid');
    expect(classifyPreviewLayout(captured)).toMatchObject({ available: false,
      diagnostics: [expect.objectContaining({ code: 'UNSUPPORTED_PREVIEW_LAYOUT_VERSION', path: optionsPath })] });
  });

  it.each(['Yaml', 'Json', 'Xml#literal', '"Xml # literal"', "'Xml # literal'"])
    ('rejects unsupported serialization scalar %s', async format => {
      const { classifyPreviewLayout } = await import('../../src/parsers/exploded-preview/v2/layout');
      const captured = await snapshot({ ...files(), [optionsPath]: bytes(profile.replace('serialization_format: Xml', `serialization_format: ${format}`)) });
      expect(classifyPreviewLayout(captured).diagnostics).toContainEqual(expect.objectContaining({ code: 'UNSUPPORTED_PREVIEW_SERIALIZATION', path: optionsPath }));
    });

  it.each([
    profile.replace('xml_attribute_per_line: false', 'xml_attribute_per_line: true'),
    profile.replace('omit_export_date: true', 'omit_export_date: false'),
    profile.replace('unsafe_skip_dependency_check: false', 'unsafe_skip_dependency_check: true'),
    profile + 'future_setting: true\n',
  ])('rejects settings outside the agreed default split profile', async text => {
    const { classifyPreviewLayout } = await import('../../src/parsers/exploded-preview/v2/layout');
    const captured = await snapshot({ ...files(), [optionsPath]: bytes(text) });
    expect(classifyPreviewLayout(captured).diagnostics).toContainEqual(expect.objectContaining({ code: 'UNSUPPORTED_PREVIEW_OPTIONS', path: optionsPath }));
  });

  it.each([
    '', 'schema_version 2', profile + 'schema_version: 2\n',
    profile.replace('omit_export_date: true\n', ''),
    profile.replace('serialization_format: Xml', '  serialization_format: Xml'),
    profile.replace('serialization_format: Xml', 'serialization_format:\n  value: Xml'),
    profile.replace('unsafe_skip_dependency_check: false', 'unsafe_skip_dependency_check: false#suffix'),
    profile.replace('serialization_format: Xml', 'serialization_format: "Xml'),
  ])('reports malformed or incomplete flat options separately', async text => {
    const { classifyPreviewLayout } = await import('../../src/parsers/exploded-preview/v2/layout');
    const captured = await snapshot({ ...files(), [optionsPath]: bytes(text) });
    expect(classifyPreviewLayout(captured).diagnostics).toContainEqual(expect.objectContaining({ code: 'MALFORMED_PREVIEW_OPTIONS', path: optionsPath }));
  });

  it.each([
    '\uFEFF# byte-format variant\r\n' + profile.replaceAll('\n', '\r\n'),
    profile.replaceAll(': ', ' :   ').replaceAll('\n', '  # inline comment\n'),
    profile.replace('2', '"2"').replace('Xml', "'Xml'").replaceAll('false', 'FALSE'),
    '---\n' + profile + '...\n',
  ])('accepts supported byte-format variants while preserving their raw bytes', async text => {
    const { classifyPreviewLayout } = await import('../../src/parsers/exploded-preview/v2/layout');
    const captured = await snapshot({ ...files(), [optionsPath]: bytes(text) });
    expect(classifyPreviewLayout(captured).available).toBe(true);
    expect(captured.readRaw(optionsPath)).toEqual(bytes(text));
  });

  it('distinguishes missing, unreadable and invalid-UTF8 options', async () => {
    const { classifyPreviewLayout } = await import('../../src/parsers/exploded-preview/v2/layout');
    const missing = files();
    delete missing[optionsPath];
    expect(classifyPreviewLayout(await snapshot(missing)).diagnostics).toContainEqual(expect.objectContaining({ code: 'MISSING_PREVIEW_OPTIONS' }));
    expect(classifyPreviewLayout(await snapshot(files(), false, optionsPath)).diagnostics)
      .toContainEqual(expect.objectContaining({ code: 'UNREADABLE_PREVIEW_OPTIONS' }));
    expect(classifyPreviewLayout(await snapshot({ ...files(), [optionsPath]: new Uint8Array([0xff]) })).diagnostics)
      .toContainEqual(expect.objectContaining({ code: 'MALFORMED_PREVIEW_OPTIONS' }));
  });

  it('classifies options-only and metadata-only snapshots without requiring a controller decode', async () => {
    const { classifyPreviewLayout } = await import('../../src/parsers/exploded-preview/v2/layout');
    const onlyOptions = await capturePreviewSnapshot({ entries: [{ path: optionsPath, sizeBytes: bytes(profile).byteLength }], readBytes: async () => bytes(profile) });
    expect(classifyPreviewLayout(onlyOptions)).toMatchObject({ available: true, entries: [{ path: optionsPath, role: 'options' }] });
    const metadata = await capturePreviewSnapshot({ entries: [{ path: 'manifest.json', sizeBytes: 2 }], readBytes: async () => bytes('{}') });
    expect(classifyPreviewLayout(metadata)).toMatchObject({ available: false, entries: [{ path: 'manifest.json', role: 'manifest' }] });
  });

  it('keeps the same live operation context across classification and never resets or disposes it', async () => {
    const { classifyPreviewLayout } = await import('../../src/parsers/exploded-preview/v2/layout');
    const caller = new AbortController();
    const op = createPreviewOperation({ signal: caller.signal });
    const dispose = vi.spyOn(op, 'dispose');
    const payloads = files();
    const captured = await capturePreviewSnapshot({ entries: Object.entries(payloads).map(([path, value]) => ({ path, sizeBytes: value.byteLength })), readBytes: async path => payloads[path] }, op);
    expect(classifyPreviewLayout(captured).available).toBe(true);
    expect(dispose).not.toHaveBeenCalled();
    expect(op.decodeXml('<Later/>', 'later.xml').success).toBe(true);
    caller.abort();
    expect(classifyPreviewLayout(captured).diagnostics).toContainEqual(expect.objectContaining({ code: 'PARSE_CANCELLED' }));
    expect(captured.readRaw(optionsPath)).toEqual(bytes(profile));
    op.dispose();
  });

  it('identifies the observed options path when its deadline expires after retrieving raw bytes', async () => {
    const { classifyPreviewLayout } = await import('../../src/parsers/exploded-preview/v2/layout');
    const actualOptionsPath = 'rslogix5000content/EXPORT-OPTIONS.YAML';
    let now = performance.now();
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    const op = createPreviewOperation({ timeoutMs: 60_000 });
    try {
      const captured = await capturePreviewSnapshot({
        entries: [{ path: actualOptionsPath, sizeBytes: bytes(profile).byteLength }],
        readBytes: async () => bytes(profile),
      }, op);
      const result = classifyPreviewLayout({ ...captured, readRaw(path) {
        const raw = captured.readRaw(path);
        if (path === actualOptionsPath) now = op.options.deadlineMs! + 1;
        return raw;
      } });
      const diagnostic = result.diagnostics.find(item => item.code === 'PARSE_TIMEOUT');
      expect(result.available).toBe(false);
      expect(diagnostic?.path).toBe(actualOptionsPath);
      expect(captured.readRaw(diagnostic!.path)).toEqual(bytes(profile));
    } finally { op.dispose(); }
  });
});
