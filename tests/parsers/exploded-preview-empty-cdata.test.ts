import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { openExplodedPreview, parseDocumentString } from '../../src';
import files from '../fixtures/exploded-preview/empty-cdata/source-files.json';

it('matches actual native empty, whitespace and nonempty CDATA/ordinary decorated scalar data without inventing text', async () => {
  const encode = (text: string) => new TextEncoder().encode(text), hash = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
  const bytes = Object.fromEntries(Object.entries(files).map(([path, text]) => [path, encode(text)]));
  bytes['manifest.json'] = encode(JSON.stringify({ schemaVersion: 2, fixture: { testGenerated: true }, source: { path: 'Authored.ACD', sizeBytes: 0, sha256: hash(new Uint8Array()) },
    generator: { helperVersion: 'test', vendorRevision: '923a9675a53637515c8a5088ff7eed41a9b3eb82', formatVersion: 2,
      configurationSha256: hash(bytes['RSLogix5000Content/export-options.yaml']) }, files: Object.entries(bytes).map(([path, data]) => ({ path, sizeBytes: data.byteLength, sha256: hash(data) })) }));
  const revision = await openExplodedPreview({ entries: Object.entries(bytes).map(([path, data]) => ({ path, sizeBytes: data.byteLength })), readBytes: async path => bytes[path] });
  const native = parseDocumentString(readFileSync(new URL('../fixtures/exploded-preview/empty-cdata/reference.L5X', import.meta.url), 'utf8'), 'l5x');
  expect(revision.diagnostics).toEqual([]);
  expect(revision.parseResult.success).toBe(true);
  expect(revision.parseResult.data).toEqual(native.data);
  expect(revision.parseResult.status).toBe(native.status);
  expect(revision.parseResult.warnings).toEqual(native.warnings);
  for (const [path, text] of Object.entries(files)) expect(revision.readRaw(path)).toEqual(encode(text));
});

it('bounds generated native scalar indentation before allocating repeated text nodes', async () => {
  const root = 'RSLogix5000Content', encode = (text: string) => new TextEncoder().encode(text), hash = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
  const path = `${root}/AddOnInstructionDefinitions/A/A.xml`;
  const values = {
    [`${root}/${root}.xml`]: '<RSLogix5000Content TargetType="Controller" TargetName="C"><Controller Name="C"><AddOnInstructionDefinitions/></Controller></RSLogix5000Content>',
    [`${root}/export-options.yaml`]: files[`${root}/export-options.yaml`],
    [path]: '<AddOnInstructionDefinition Name="A"><Parameters><Parameter Name="P" DataType="STRING"><DefaultData Format="Decorated"><DataValue DataType="STRING">' + '<!--c-->'.repeat(30) + '</DataValue></DefaultData></Parameter></Parameters></AddOnInstructionDefinition>',
  };
  const bytes = Object.fromEntries(Object.entries(values).map(([name, text]) => [name, encode(text)]));
  bytes['manifest.json'] = encode(JSON.stringify({ schemaVersion: 2, fixture: { testGenerated: true }, source: { path: 'Authored.ACD', sizeBytes: 0, sha256: hash(new Uint8Array()) },
    generator: { helperVersion: 'test', vendorRevision: '923a9675a53637515c8a5088ff7eed41a9b3eb82', formatVersion: 2, configurationSha256: hash(bytes[`${root}/export-options.yaml`]) },
    files: Object.entries(bytes).map(([name, data]) => ({ path: name, sizeBytes: data.byteLength, sha256: hash(data) })) }));
  const revision = await openExplodedPreview({ entries: Object.entries(bytes).map(([name, data]) => ({ path: name, sizeBytes: data.byteLength })), readBytes: async name => bytes[name] }, { resourceLimits: { maxXmlNodes: 20 } });
  expect(revision.parseResult.success).toBe(false);
  expect(revision.diagnostics).toContainEqual(expect.objectContaining({ code: 'XML_NODE_LIMIT_EXCEEDED', path }));
  expect(revision.readRaw(path)).toEqual(encode(values[path]));
});
