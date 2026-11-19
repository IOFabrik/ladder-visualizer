import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { compareExplodedPreviews, openExplodedPreview } from '../../src';

// Controlled incomplete declarations, not claims about valid Studio exports.
const root = 'RSLogix5000Content', skeleton = `${root}/${root}.xml`, options = `${root}/export-options.yaml`;
const encode = (text: string) => new TextEncoder().encode(text);
const hash = (value: Uint8Array) => createHash('sha256').update(value).digest('hex');
async function open(path: string, content: string, extra: Record<string, string> = {}, expectSuccess = true) {
  const files = Object.fromEntries(Object.entries({
    [skeleton]: '<RSLogix5000Content TargetType="Controller" TargetName="C" SoftwareRevision="34.01"><Controller Name="C"><Tags/><Modules/><Tasks/><Programs/><AddOnInstructionDefinitions/><DataTypes/></Controller></RSLogix5000Content>',
    [options]: 'schema_version: 2\nserialization_format: Xml\nxml_attribute_per_line: false\nomit_export_date: true\nunsafe_skip_dependency_check: false\n', [path]: content, ...extra,
  }).map(([name, value]) => [name, encode(value)]));
  files['manifest.json'] = encode(JSON.stringify({ schemaVersion: 2, fixture: { testGenerated: true },
    source: { path: 'Controlled.ACD', sizeBytes: 0, sha256: hash(new Uint8Array()) },
    generator: { helperVersion: 'controlled', vendorRevision: '923a9675a53637515c8a5088ff7eed41a9b3eb82', formatVersion: 2, configurationSha256: hash(files[options]) },
    files: Object.entries(files).map(([path, bytes]) => ({ path, sizeBytes: bytes.byteLength, sha256: hash(bytes) })) }));
  const revision = await openExplodedPreview({ entries: Object.entries(files).map(([path, bytes]) => ({ path, sizeBytes: bytes.byteLength })), async readBytes(path) { return files[path]; } });
  expect(revision.parseResult.success).toBe(expectSuccess); expect(revision.integrity.status).toBe('valid');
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

describe.each(cases.filter(test => test.name.startsWith('AOI')))('independent routine edits beside $name uncertainty', test => {
  it.each([false, true].flatMap(namedEdit => [false, true].map(reverse => ({ namedEdit, reverse }))))('uses only reliable in-file declarations for changed state ($namedEdit, reverse $reverse)', async ({ namedEdit, reverse }) => {
    const routinePath = `${root}/AddOnInstructionDefinitions/A/Routines/Logic.xml`;
    const routine = (text: string) => `<Routine Name="Logic" Type="RLL"><RLLContent><Rung Number="0"><Text><![CDATA[${text}]]></Text></Rung></RLLContent></Routine>`;
    const descriptor = (type: string, known: string) => test.xml('', type, known).replace('</AddOnInstructionDefinition>', '<Routines/></AddOnInstructionDefinition>');
    const previous = await open(test.path, descriptor('DINT', 'DINT'), { [routinePath]: routine('NOP();') });
    const current = await open(test.path, descriptor('REAL', namedEdit ? 'REAL' : 'DINT'), { [routinePath]: routine('AFI();') });
    const comparison = compareExplodedPreviews(reverse ? current : previous, reverse ? previous : current,
      [{ path: test.path, status: 'modified' }, { path: routinePath, status: 'modified' }]);
    const subject = comparison.subjects[0];
    expect(subject.state).toBe(namedEdit ? 'changed' : 'unavailable');
    expect(subject.correspondence).toHaveLength(1);
    if (!namedEdit) expect(subject.typed).toBeUndefined();
    else {
      expect(subject.typed?.aois[0].routineDiffs).toEqual([]);
      const values = test.collection === 'parameters' ? subject.typed?.aois[0].newAOI?.parameters : subject.typed?.aois[0].newAOI?.localTags;
      expect(values?.find(value => value.name === 'Known')?.dataType).toBe(reverse ? 'DINT' : 'REAL');
    }
    expect(comparison.subjects[1].state).toBe('changed');
    expect(comparison.subjects[1].routines[0].diff.rungDiffs?.[0]).toMatchObject({
      oldRung: { raw: reverse ? 'AFI();' : 'NOP();' }, newRung: { raw: reverse ? 'NOP();' : 'AFI();' },
    });
  });
});

describe('inline declarations and detached resource correspondence', () => {
  it.each([false, true])('keeps resource identities unavailable when a captured controller is foreign (reverse %s)', async reverse => {
    const content = (namespace: string) => `<RSLogix5000Content TargetType="Controller" TargetName="C" SoftwareRevision="34.01"><Controller ${namespace} Name="C"><Tags/></Controller></RSLogix5000Content>`;
    const foreign = await open(skeleton, content('xmlns="urn:foreign"'), {}, false), native = await open(skeleton, content(''));
    const subject = compareExplodedPreviews(reverse ? native : foreign, reverse ? foreign : native,
      [{ path: skeleton, status: 'modified' }]).subjects[0];
    expect(subject.state).toBe('unavailable'); expect(subject.typed).toBeUndefined();
    expect(subject.entries.length).toBeGreaterThan(0);
    expect(subject.entries.every(entry => entry.state === 'unavailable')).toBe(true);
    expect((reverse ? subject.previous : subject.current).owners.length).toBeGreaterThan(0);
    expect(new TextDecoder().decode(foreign.readRaw(skeleton))).toBe(content('xmlns="urn:foreign"'));
  });

  it('keeps a reliable controller description beside uncertain inline owner changes', async () => {
    const source = (description: string, name: string) => `<RSLogix5000Content TargetType="Controller" TargetName="C" SoftwareRevision="34.01"><Controller Name="C"><Description>${description}</Description><Programs><Program ${name}><Routines/></Program></Programs></Controller></RSLogix5000Content>`;
    const previous = await open(skeleton, source('Old description', ''));
    const current = await open(skeleton, source('New description', 'Name="P"'));
    for (const reverse of [false, true]) {
      const subject = compareExplodedPreviews(reverse ? current : previous, reverse ? previous : current,
        [{ path: skeleton, status: 'modified' }]).subjects[0];
      expect(subject.state).toBe('changed');
      expect(subject.typed?.controllerInfo.changes).toContainEqual({ property: 'description',
        oldValue: reverse ? 'New description' : 'Old description', newValue: reverse ? 'Old description' : 'New description' });
      expect(subject.correspondence).toHaveLength(1);
      expect(subject.typed?.programs).toEqual([]);
    }
  });

  it.each([false, true])('retains an unnamed inline tag as an uncertain counterpart (reverse %s)', async reverse => {
    const descriptorPath = `${root}/Programs/P/P.xml`, tagPath = `${root}/Programs/P/Tags/New.xml`;
    const previous = await open(descriptorPath, '<Program Name="P"><Tags><Tag DataType="DINT"/></Tags></Program>');
    const current = await open(descriptorPath, '<Program Name="P"><Tags/></Program>', {
      [tagPath]: '<Tag Name="New" DataType="DINT"/>',
    });
    const subject = compareExplodedPreviews(reverse ? current : previous, reverse ? previous : current,
      [{ path: tagPath, status: reverse ? 'removed' : 'added' }]).subjects[0];
    expect(subject.state).toBe('unavailable');
    expect(subject.entries).toHaveLength(1);
    expect(subject.entries[0].state).toBe('unavailable');
    const entry = reverse ? subject.entries[0].previous : subject.entries[0].current;
    expect(entry).toMatchObject({ kind: 'tag', data: { name: 'New' } });
    expect(subject.correspondence).toHaveLength(1);
    const issue = subject.correspondence[0];
    expect(issue.reason).toBe('missing-key');
    expect(reverse ? issue.oldItems : issue.newItems).toContain(entry!.data);
    expect(reverse ? issue.newItems : issue.oldItems).toContainEqual(expect.objectContaining({ dataType: 'DINT' }));
    expect(subject.routines).toEqual([]);
  });
});

describe.each([
  { kind: 'program', collection: 'Programs', element: 'Program', child: 'Routines/Logic.xml', xml: '<Routine Name="Logic" Type="RLL"><RLLContent/></Routine>' },
  { kind: 'program', collection: 'Programs', element: 'Program', child: 'Tags/Value.xml', xml: '<Tag Name="Value" DataType="DINT"/>' },
  { kind: 'aoi', collection: 'AddOnInstructionDefinitions', element: 'AddOnInstructionDefinition', child: 'Routines/Logic.xml', xml: '<Routine Name="Logic" Type="RLL"><RLLContent/></Routine>' },
])('uncertain inline $kind ancestry of $child', test => {
  it.each([false, true])('requires Raw for detached descendants while retaining healthy owners (reverse %s)', async reverse => {
    const descriptor = `${root}/${test.collection}/P/P.xml`, path = `${root}/${test.collection}/P/${test.child}`;
    const qDescriptor = `${root}/Programs/Q/Q.xml`, qRoutine = `${root}/Programs/Q/Routines/Healthy.xml`;
    const healthy = (text: string) => `<Routine Name="Healthy" Type="RLL"><RLLContent><Rung Number="0"><Text>${text}</Text></Rung></RLLContent></Routine>`;
    const envelope = `<RSLogix5000Content TargetType="Controller" TargetName="C" SoftwareRevision="34.01"><Controller Name="C"><Tags/><Modules/><Tasks/><DataTypes/><Programs>${test.kind === 'program' ? '<Program><Tags/><Routines/></Program>' : ''}</Programs><AddOnInstructionDefinitions>${test.kind === 'aoi' ? '<AddOnInstructionDefinition><Routines/></AddOnInstructionDefinition>' : ''}</AddOnInstructionDefinitions></Controller></RSLogix5000Content>`;
    const previous = await open(skeleton, envelope, {
      [qDescriptor]: '<Program Name="Q"><Routines/></Program>', [qRoutine]: healthy('NOP();'),
    });
    const current = await open(descriptor, `<${test.element} Name="P"><Tags/><Routines/></${test.element}>`, {
      [path]: test.xml, [qDescriptor]: '<Program Name="Q"><Routines/></Program>', [qRoutine]: healthy('AFI();'),
    });
    const old = reverse ? current : previous, next = reverse ? previous : current;
    const subjects = compareExplodedPreviews(old, next,
      [{ path, status: reverse ? 'removed' : 'added' }, { path: qRoutine, status: 'modified' }]).subjects;
    const subject = subjects[0];
    expect(subject.state).toBe('unavailable'); expect(subject.typed).toBeUndefined();
    expect(subject.entries).toHaveLength(1); expect(subject.entries[0].state).toBe('unavailable');
    expect(subject.correspondence).toHaveLength(1);
    const issue = subject.correspondence[0];
    expect(issue).toMatchObject({ collection: test.kind === 'program' ? 'programs' : 'aois', reason: 'missing-key' });
    expect(issue.oldItems).toHaveLength(1); expect(issue.newItems).toHaveLength(1);
    const resources = reverse ? old.parseResult.data!.resources : next.parseResult.data!.resources;
    const namedOwner = resources.find(resource => resource.kind === test.kind && resource.data.name === 'P');
    expect(reverse ? issue.oldItems : issue.newItems).toContain(namedOwner!.data);
    expect(subjects[1].state).toBe('changed'); expect(subjects[1].correspondence).toEqual([]);
    expect(subjects[1].routines[0].current?.owner.data.name).toBe('Q');
    expect(new TextDecoder().decode((reverse ? old : next).readRaw(path))).toBe(test.xml);
  });
});

describe.each([
  { kind: 'tag', oldPath: `${root}/Tags/Foreign.xml`, path: `${root}/Tags/New.xml`, xml: (foreign: string) => `<Tag ${foreign} Name="New" DataType="DINT"/>` },
  { kind: 'dataType', oldPath: `${root}/DataTypes/Foreign.xml`, path: `${root}/DataTypes/New.xml`, xml: (foreign: string) => `<DataType ${foreign} Name="New"><Members/></DataType>` },
  { kind: 'module', oldPath: `${root}/Modules/Foreign.xml`, path: `${root}/Modules/New.xml`, xml: (foreign: string) => `<Module ${foreign} Name="New"/>` },
  { kind: 'program', oldPath: `${root}/Programs/Foreign/Foreign.xml`, path: `${root}/Programs/New/New.xml`, xml: (foreign: string) => `<Program ${foreign} Name="New"><Routines/></Program>` },
  { kind: 'aoi', oldPath: `${root}/AddOnInstructionDefinitions/Foreign/Foreign.xml`, path: `${root}/AddOnInstructionDefinitions/New/New.xml`, xml: (foreign: string) => `<AddOnInstructionDefinition ${foreign} Name="New"><Routines/></AddOnInstructionDefinition>` },
])('known foreign $kind resource pairing', test => {
  it.each([false, true])('keeps foreign declarations out of native counterpart groups (reverse %s)', async reverse => {
    const previous = await open(test.oldPath, test.xml('xmlns="urn:vendor"'));
    const current = await open(test.path, test.xml(''));
    const subject = compareExplodedPreviews(reverse ? current : previous, reverse ? previous : current,
      [{ path: test.path, status: reverse ? 'removed' : 'added' }]).subjects[0];
    expect(subject.entries).toHaveLength(1);
    expect(subject.entries[0].state).toBe(reverse ? 'removed' : 'added');
    expect(reverse ? subject.entries[0].current : subject.entries[0].previous).toBeUndefined();
    expect(subject.state).toBe('changed'); expect(subject.correspondence).toEqual([]);
    expect(previous.parseResult.data!.resources.some(resource => resource.kind === test.kind && resource.data.name === 'New')).toBe(true);
    expect(new TextDecoder().decode(previous.readRaw(test.oldPath))).toBe(test.xml('xmlns="urn:vendor"'));
  });
});
