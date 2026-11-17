import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { compareExplodedPreviews, openExplodedPreview } from '../../src';

// Controlled incomplete declarations, not claims about valid Studio exports.
const root = 'RSLogix5000Content', skeleton = `${root}/${root}.xml`, options = `${root}/export-options.yaml`;
const encode = (text: string) => new TextEncoder().encode(text);
const hash = (value: Uint8Array) => createHash('sha256').update(value).digest('hex');
async function open(path: string, content: string) {
  const files = Object.fromEntries(Object.entries({
    [skeleton]: '<RSLogix5000Content TargetType="Controller" TargetName="C" SoftwareRevision="34.01"><Controller Name="C"><AddOnInstructionDefinitions/><DataTypes/></Controller></RSLogix5000Content>',
    [options]: 'schema_version: 2\nserialization_format: Xml\nxml_attribute_per_line: false\nomit_export_date: true\nunsafe_skip_dependency_check: false\n', [path]: content,
  }).map(([name, value]) => [name, encode(value)]));
  files['manifest.json'] = encode(JSON.stringify({ schemaVersion: 2, fixture: { testGenerated: true },
    source: { path: 'Controlled.ACD', sizeBytes: 0, sha256: hash(new Uint8Array()) },
    generator: { helperVersion: 'controlled', vendorRevision: '923a9675a53637515c8a5088ff7eed41a9b3eb82', formatVersion: 2, configurationSha256: hash(files[options]) },
    files: Object.entries(files).map(([path, bytes]) => ({ path, sizeBytes: bytes.byteLength, sha256: hash(bytes) })) }));
  const revision = await openExplodedPreview({ entries: Object.entries(files).map(([path, bytes]) => ({ path, sizeBytes: bytes.byteLength })), async readBytes(path) { return files[path]; } });
  expect(revision.parseResult.success).toBe(true); expect(revision.integrity.status).toBe('valid');
  return revision;
}
const cases = [
  { name: 'AOI parameter', collection: 'parameters', path: `${root}/AddOnInstructionDefinitions/A/A.xml`,
    xml: (name: string, type: string, known = 'DINT') => `<AddOnInstructionDefinition Name="A"><Parameters><Parameter ${name} DataType="${type}" Usage="Input"/><Parameter Name="Known" DataType="${known}" Usage="Input"/></Parameters></AddOnInstructionDefinition>` },
  { name: 'AOI local tag', collection: 'localTags', path: `${root}/AddOnInstructionDefinitions/A/A.xml`,
    xml: (name: string, type: string, known = 'DINT') => `<AddOnInstructionDefinition Name="A"><LocalTags><LocalTag ${name} DataType="${type}"/><LocalTag Name="Known" DataType="${known}"/></LocalTags></AddOnInstructionDefinition>` },
  { name: 'UDT member', collection: 'members', path: `${root}/DataTypes/T.xml`,
    xml: (name: string, type: string, known = 'DINT') => `<DataType Name="T"><Members><Member ${name} DataType="${type}"/><Member Name="Known" DataType="${known}"/></Members></DataType>` },
];

describe.each(cases)('scoped incomplete identity for $name', test => {
  it.each(['', 'Name=""'])('retains every omitted/empty-name occurrence and requires Raw (%s)', async name => {
    const previous = await open(test.path, test.xml(name, 'DINT')), current = await open(test.path, test.xml(name, 'REAL'));
    for (const [old, next] of [[previous, current], [current, previous], [previous, previous]]) {
      const subject = compareExplodedPreviews(old, next, [{ path: test.path, status: 'modified' }]).subjects[0];
      expect(subject.state).toBe('unavailable'); expect(subject.typed).toBeUndefined();
      expect(subject.correspondence).toHaveLength(1);
      const issue = subject.correspondence[0];
      expect(issue).toMatchObject({ collection: test.collection, reason: 'missing-key' });
      expect(issue.oldItems).toHaveLength(1); expect(issue.newItems).toHaveLength(1);
      expect(issue.oldItems[0]).toMatchObject({ dataType: old === current ? 'REAL' : 'DINT' });
      expect(issue.newItems[0]).toMatchObject({ dataType: next === current ? 'REAL' : 'DINT' });
      expect(subject.coverage.limits).toContainEqual(expect.objectContaining({ code: 'AMBIGUOUS_CORRESPONDENCE' }));
      expect(new TextDecoder().decode(next.readRaw(test.path))).toContain(test.xml(name, next === current ? 'REAL' : 'DINT'));
    }
  });

  it('retains named sibling edits while preserving the uncertain child separately', async () => {
    const previous = await open(test.path, test.xml('', 'DINT')), current = await open(test.path, test.xml('', 'DINT', 'REAL'));
    const subject = compareExplodedPreviews(previous, current, [{ path: test.path, status: 'modified' }]).subjects[0];
    expect(subject.state).toBe('changed'); expect(subject.typed).toBeDefined();
    expect(subject.correspondence).toHaveLength(1);
    expect(subject.correspondence[0].oldItems).toHaveLength(1); expect(subject.correspondence[0].newItems).toHaveLength(1);
    expect(subject.correspondence[0].oldItems[0].name).toBeUndefined();
    expect(subject.correspondence[0].newItems[0].name).toBeUndefined();
  });
});
