import { describe, expect, it } from 'vitest';
import { indexExplodedPreview } from '../../src';
import { classifyPath } from '../../src/parsers/exploded-preview/v2/layout';
import { previewFiles, previewOptions as profile, previewOptionsPath as optionsPath, previewRoot as root, previewSource } from '../preview-source';

const indexWith = (options: string | Uint8Array) => indexExplodedPreview(previewSource(previewFiles({ [optionsPath]: options })));

describe('v2 preview file routes', () => {
  it.each([
    ['manifest.json', { role: 'manifest' }],
    ['.gitattributes', { role: 'attributes' }],
    [optionsPath, { role: 'options' }],
    [`${root}/${root}.xml`, { role: 'skeleton' }],
    ...['DataTypes', 'Modules', 'AlarmDefinitions', 'Tags', 'Tasks', 'Trends', 'DataLogs'].map(collection =>
      [`${root}/${collection}/A.xml`, { role: 'collection', collection }] as const),
    [`${root}/AddOnInstructionDefinitions/A/A.xml`, { role: 'descriptor', collection: 'AddOnInstructionDefinitions',
      owner: { kind: 'aoi', directory: `${root}/AddOnInstructionDefinitions/A` } }],
    [`${root}/AddOnInstructionDefinitions/A/Routines/Logic.xml`, { role: 'routine', collection: 'Routines',
      owner: { kind: 'aoi', directory: `${root}/AddOnInstructionDefinitions/A` } }],
    [`${root}/AddOnInstructionDefinitions/A/Routines/Logic.Original.st`, { role: 'structured-text', collection: 'Routines',
      owner: { kind: 'aoi', directory: `${root}/AddOnInstructionDefinitions/A` } }],
    [`${root}/Programs/P/P.xml`, { role: 'descriptor', collection: 'Programs', owner: { kind: 'program', directory: `${root}/Programs/P` } }],
    [`${root}/Programs/P/Tags/Local.xml`, { role: 'collection', collection: 'Tags', owner: { kind: 'program', directory: `${root}/Programs/P` } }],
    [`${root}/Programs/P/Routines/Main.xml`, { role: 'routine', collection: 'Routines', owner: { kind: 'program', directory: `${root}/Programs/P` } }],
  ] as const)('classifies %s', (path, expected) => {
    expect(classifyPath(path)).toEqual({ entry: { path, ...expected } });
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
  ])('reports the unsupported route %s and keeps the project available', async (path, code, directory) => {
    expect(classifyPath(path)).toMatchObject({ entry: { path, role: 'unsupported' }, diagnostic: { code, path, directory } });
    const index = await indexExplodedPreview(previewSource(previewFiles({ [path]: '<Unknown/>' })));
    expect(index.available).toBe(true);
    expect(index.programs.map(program => program.name)).toEqual(['P']);
    expect(index.diagnostics).toContainEqual(expect.objectContaining({ code, path }));
  });
});

describe('v2 preview options', () => {
  it.each([
    ['no version', profile.replace('schema_version: 2\n', ''), 'UNSUPPORTED_PREVIEW_LAYOUT_VERSION'],
    ['an old version', profile.replace('schema_version: 2', 'schema_version: 1'), 'UNSUPPORTED_PREVIEW_LAYOUT_VERSION'],
    ['a future version', profile.replace('schema_version: 2', 'schema_version: 99'), 'UNSUPPORTED_PREVIEW_LAYOUT_VERSION'],
    ...['Yaml', 'Json', 'Xml#literal', '"Xml # literal"', "'Xml # literal'"].map(format =>
      [`the format ${format}`, profile.replace('serialization_format: Xml', `serialization_format: ${format}`), 'UNSUPPORTED_PREVIEW_SERIALIZATION'] as const),
    ['one attribute per line', profile.replace('xml_attribute_per_line: false', 'xml_attribute_per_line: true'), 'UNSUPPORTED_PREVIEW_OPTIONS'],
    ['export dates', profile.replace('omit_export_date: true', 'omit_export_date: false'), 'UNSUPPORTED_PREVIEW_OPTIONS'],
    ['a skipped dependency check', profile.replace('unsafe_skip_dependency_check: false', 'unsafe_skip_dependency_check: true'), 'UNSUPPORTED_PREVIEW_OPTIONS'],
    ['an unknown setting', profile + 'future_setting: true\n', 'UNSUPPORTED_PREVIEW_OPTIONS'],
    ['an empty file', '', 'MALFORMED_PREVIEW_OPTIONS'],
    ['a missing colon', 'schema_version 2', 'MALFORMED_PREVIEW_OPTIONS'],
    ['a repeated key', profile + 'schema_version: 2\n', 'MALFORMED_PREVIEW_OPTIONS'],
    ['a missing key', profile.replace('omit_export_date: true\n', ''), 'MALFORMED_PREVIEW_OPTIONS'],
    ['uneven indentation', profile.replace('serialization_format: Xml', '  serialization_format: Xml'), 'MALFORMED_PREVIEW_OPTIONS'],
    ['a nested value', profile.replace('serialization_format: Xml', 'serialization_format:\n  value: Xml'), 'MALFORMED_PREVIEW_OPTIONS'],
    ['text after a flag', profile.replace('unsafe_skip_dependency_check: false', 'unsafe_skip_dependency_check: false#suffix'), 'MALFORMED_PREVIEW_OPTIONS'],
    ['an open quote', profile.replace('serialization_format: Xml', 'serialization_format: "Xml'), 'MALFORMED_PREVIEW_OPTIONS'],
    ['bytes that are not UTF-8', new Uint8Array([0xff]), 'MALFORMED_PREVIEW_OPTIONS'],
  ] as const)('refuses options with %s', async (_label, options, code) => {
    const index = await indexWith(options);
    expect(index.available).toBe(false);
    expect(index.diagnostics).toContainEqual(expect.objectContaining({ code, path: optionsPath }));
  });

  it.each([
    '\uFEFF# byte-format variant\r\n' + profile.replaceAll('\n', '\r\n'),
    profile.replaceAll(': ', ' :   ').replaceAll('\n', '  # inline comment\n'),
    profile.replace('2', '"2"').replace('Xml', "'Xml'").replaceAll('false', 'FALSE'),
    '---\n' + profile + '...\n',
  ])('accepts supported spellings of the same options', async options => {
    expect(await indexWith(options)).toMatchObject({ available: true, diagnostics: [] });
  });

  it('distinguishes missing options from unreadable options', async () => {
    const { [optionsPath]: _options, ...files } = previewFiles();
    expect((await indexExplodedPreview(previewSource(files))).diagnostics).toContainEqual(expect.objectContaining({ code: 'MISSING_PREVIEW_OPTIONS', path: optionsPath }));
    const source = previewSource(previewFiles());
    const unreadable = { ...source, readBytes: async () => { throw new Error('Unavailable'); } };
    expect((await indexExplodedPreview(unreadable)).diagnostics).toContainEqual(expect.objectContaining({ code: 'UNREADABLE_PREVIEW_OPTIONS', path: optionsPath }));
  });
});
