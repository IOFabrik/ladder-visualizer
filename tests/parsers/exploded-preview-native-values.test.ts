import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { compareExplodedPreviews, openExplodedPreview, parseDocumentString } from '../../src';
import { openedPreviewStates } from '../../src/parsers/exploded-preview/open-exploded-preview';
import { readXml } from '../../src/parsers/l5x/read-xml';
import cases from '../fixtures/exploded-preview/native-values/cases.json';

const fixture = new URL('../fixtures/exploded-preview/native-values/', import.meta.url);
const harnessPath = new URL('../../scripts/exploded-preview-corpus.mjs', import.meta.url).href;
const encode = (text: string) => new TextEncoder().encode(text);
const hash = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
function source(files: Record<string, string>) {
  const bytes = Object.fromEntries(Object.entries(files).map(([path, text]) => [path, encode(text)]));
  bytes['manifest.json'] = encode(JSON.stringify({ schemaVersion: 2, fixture: { testGenerated: true }, source: { path: 'Authored.ACD', sizeBytes: 0, sha256: hash(new Uint8Array()) },
    generator: { helperVersion: 'test', vendorRevision: '923a9675a53637515c8a5088ff7eed41a9b3eb82', formatVersion: 2,
      configurationSha256: hash(bytes['RSLogix5000Content/export-options.yaml']) },
    files: Object.entries(bytes).map(([path, data]) => ({ path, sizeBytes: data.byteLength, sha256: hash(data) })) }));
  return { entries: Object.entries(bytes).map(([path, data]) => ({ path, sizeBytes: data.byteLength })), readBytes: async (path: string) => bytes[path] };
}

describe('native XML values across every preview attachment route', () => {
  it.each(cases)('matches the actual native whole document for $id while retaining physical evidence', async row => {
    const { assertDocumentParity } = await import(/* @vite-ignore */ harnessPath);
    const revision = await openExplodedPreview(source(row.files));
    const literal = await openExplodedPreview(source(row.literalFiles));
    const oracle = parseDocumentString(readFileSync(new URL(`oracles/${row.id}.L5X`, fixture), 'utf8'), 'l5x');
    expect(revision.diagnostics).toEqual([]);
    expect(literal.diagnostics).toEqual([]);
    expect(revision.integrity.status).toBe('valid');
    expect(revision.parseResult.success).toBe(true);
    // EncodedData is an original physical capture, not the interpreted grouped
    // XML view. Its authored ledger names the only intentionally different fields.
    const expected = structuredClone(oracle);
    for (const opaque of row.physicalOpaque ?? []) {
      const payload = expected.data!.encodedData.find(item => item.sourcePath === opaque.logicalPath)!;
      expect(payload).toBeDefined();
      payload.payload = opaque.payload;
      payload.attributes = opaque.attributes;
    }
    expect(assertDocumentParity(revision.parseResult, expected, row.id).equal).toBe(true);
    expect(assertDocumentParity(literal.parseResult, oracle, `${row.id}-literal`).equal).toBe(true);

    const assembly = openedPreviewStates.get(revision)!.assembly!;
    for (const physical of row.physicalAttributes) {
      const file = assembly.files.get(physical.filePath)!;
      const header = file.sourceElements.find(item => item.sourcePath === physical.sourcePath)!;
      expect(header.attributes[physical.attribute], `${physical.filePath}:${physical.sourcePath}`).toBe(physical.value);
      const matching = [...assembly.origins].filter(([, origin]) => origin.path === physical.filePath && origin.sourceElement === header);
      expect(matching).not.toHaveLength(0);
      for (const [node, origin] of matching) {
        expect(origin.sourceElement.attributes[physical.attribute]).toBe(physical.value);
        expect((node[':@'] as Record<string, unknown>)[`@_${physical.attribute}`]).toBe(physical.value);
      }
      expect(revision.resolveSource(physical.logicalPath)).toContainEqual(expect.objectContaining({ filePath: physical.filePath, sourcePath: physical.sourcePath }));
    }
    for (const opaque of row.physicalOpaque ?? []) {
      const file = assembly.files.get(opaque.filePath)!;
      // The established opaque collector indexes its root; physical XML
      // headers and origins instead use the unindexed file root.
      const encodedPath = opaque.sourcePath.replace(/^\/([^/]+)/, '/$1[1]');
      expect(file.encodedData).toContainEqual(expect.objectContaining({ sourcePath: encodedPath, payload: opaque.payload, attributes: opaque.attributes }));
      expect(revision.parseResult.data!.encodedData).toContainEqual(expect.objectContaining({ sourcePath: opaque.logicalPath, payload: opaque.payload, attributes: opaque.attributes }));
    }
    for (const [path, text] of Object.entries(row.files)) expect(revision.readRaw(path)).toEqual(encode(text));
    for (const [path, text] of Object.entries(row.literalFiles)) expect(literal.readRaw(path)).toEqual(encode(text));
    // XML spellings alone cannot fabricate a typed change. Physical byte groups
    // are intentionally independent and include the regenerated manifest.
    const files = Object.keys(row.files).filter(path => path !== 'manifest.json' && path !== '.gitattributes')
      .map(path => ({ path, status: 'modified' as const }));
    const comparison = compareExplodedPreviews(revision, literal, files);
    const opaqueTarget = oracle.data!.targetIds.some(id => oracle.data!.encodedData.some(item => item.sourcePath === id));
    for (const subject of comparison.subjects) {
      if (opaqueTarget) {
        expect(subject.typed).toBeUndefined();
        expect(subject.coverage.limits).toContainEqual(expect.objectContaining({ code: 'OPAQUE_EXPORT_TARGET' }));
      } else if (subject.typed) {
        expect(subject.typed.controllerInfo.changes).toEqual([]);
        for (const records of [subject.typed.programs, subject.typed.tasks ?? [], subject.typed.tags,
          subject.typed.dataTypes, subject.typed.aois, subject.typed.modules]) expect(records).toEqual([]);
      }
      expect(subject.routines).toEqual([]);
    }
  });

  describe('XML whitespace in decorated atomic text', () => {
    let revision: Awaited<ReturnType<typeof openExplodedPreview>>;
    beforeAll(async () => {
      revision = await openExplodedPreview(source(cases.find(row => row.id === 'xml-whitespace-boundaries')!.files));
      expect(revision.diagnostics).toEqual([]);
    });

    it.each([
      ['UnicodeLiteralNbsp', '\u00a0'],
      ['UnicodeNumericNbsp', '\u00a0'],
      ['UnicodeCommentNbsp', '\n            \u00a0'],
      ['UnicodeEmSpace', '\u2003'],
      ['XmlSpace', undefined],
      ['XmlTab', undefined],
      ['XmlLf', undefined],
      ['XmlCr', undefined],
      ['XmlCommentTab', '\n            \n          '],
      ['XmlInteriorCr', 'A\nB'],
      ['CdataNbsp', '\u00a0'],
      ['CdataWhitespace', ' \t\n\n '],
    ])('retains actual native scalar text for %s', (name, value) => {
      const tag = revision.parseResult.data!.resources.find(row => row.kind === 'tag' && row.data.name === name)!;
      if (tag.kind !== 'tag') throw new Error('Missing scalar Tag');
      const atomic = tag.data.data![0].values[0];
      expect(atomic.kind).toBe('atomic');
      if (value === undefined) expect(atomic).not.toHaveProperty('value');
      else expect(atomic).toHaveProperty('value', value);
      expect(revision.resolveSource(tag.id)[0]).toMatchObject({ filePath: `RSLogix5000Content/Tags/${name}.xml`, sourcePath: '/Tag', derived: false });
    });

    it('uses the same XML whitespace rule in parameter/local defaults and structure members', () => {
      const program = revision.parseResult.data!.resources.find(row => row.kind === 'program' && row.data.name === 'P')!;
      if (program.kind !== 'program') throw new Error('Missing Program');
      expect(program.data.parameters.find(row => row.name === 'Param')!.defaultData!.values[0]).toHaveProperty('value', '\n                \u00a0');
      expect(program.data.localTags.find(row => row.name === 'Loc')!.defaultData![0].values[0]).toHaveProperty('value', '\u2003');
      const tag = program.data.tags.find(row => row.name === 'Ptag')!;
      const structure = tag.data![0].values[0];
      if (structure.kind !== 'structure') throw new Error('Missing structure');
      expect(structure.members.find(row => row.name === 'Input')).toHaveProperty('value', '\u00a0');
      expect(structure.members.find(row => row.name === 'XmlSpace')).not.toHaveProperty('value');
      expect(structure.members.find(row => row.name === 'Cdata')).toHaveProperty('value', ' \t\n ');
    });
  });

  it('leaves the established single-file decoder spelling contract unchanged', () => {
    const xml = '<Tag Name="&#84;est" Marker="A\tB"><Description>&#55;</Description></Tag>';
    const decoded = readXml(xml);
    expect(decoded.success).toBe(true);
    expect(decoded.data!.sourceElements[0].attributes).toEqual({ Name: '&#84;est', Marker: 'A\tB' });
    expect(decoded.data!.xml.Tag).toMatchObject({ '@_Name': '&#84;est', Description: '&#55;' });
  });
});
