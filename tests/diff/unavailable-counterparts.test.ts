import { createHash } from 'node:crypto';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { openExplodedPreview, compareExplodedPreviews, type PlcResource } from '../../src';
import { openedPreviewStates } from '../../src/parsers/exploded-preview/open-exploded-preview';
import * as xml from '../../src/parsers/l5x/read-xml';
import { unknownPreviewCounterpart, unknownPreviewTaskCounterpart } from '../../src/diff/preview-counterparts';

const root = 'RSLogix5000Content', skeleton = root + '/' + root + '.xml';
const owner = (name: string) => root + '/Programs/' + name + '/' + name + '.xml';
const routine = (program: string, name: string) => root + '/Programs/' + program + '/Routines/' + name + '.xml';
const aoi = (name: string) => root + '/AddOnInstructionDefinitions/' + name + '/' + name + '.xml';
const optionsPath = root + '/export-options.yaml';
const encode = (text: string) => new TextEncoder().encode(text);
const hash = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
const rll = (name: string) => '<Routine Name="' + name + '" Type="RLL"><RLLContent><Rung Number="0" Type="N"><Text>NOP();</Text></Rung></RLLContent></Routine>';
const program = (name: string) => '<Program Name="' + name + '"><Tags/><Routines/></Program>';
const base = (): Record<string, string> => ({
  [skeleton]: '<RSLogix5000Content SoftwareRevision="34.01" TargetType="Controller" TargetName="C"><Controller Name="C"><Tags/><DataTypes/><Modules/><Tasks/><Programs/><AddOnInstructionDefinitions/></Controller></RSLogix5000Content>',
  [owner('P')]: program('P'),
});
async function open(values: Record<string, string>, faults: { missing?: string[]; unreadable?: string[] } = {}) {
  const files: Record<string, Uint8Array> = Object.fromEntries(Object.entries({
    [optionsPath]: 'schema_version: 2\nserialization_format: Xml\nxml_attribute_per_line: false\nomit_export_date: true\nunsafe_skip_dependency_check: false\n', ...values,
  }).map(([path, text]) => [path, encode(text)]));
  files['manifest.json'] = encode(JSON.stringify({ schemaVersion: 2, fixture: { testGenerated: true },
    source: { path: 'Controlled.ACD', sizeBytes: 0, sha256: hash(new Uint8Array()) },
    generator: { helperVersion: 'controlled', vendorRevision: '923a9675a53637515c8a5088ff7eed41a9b3eb82', formatVersion: 2,
      configurationSha256: hash(files[optionsPath]) },
    files: Object.entries(files).map(([path, bytes]) => ({ path, sizeBytes: bytes.byteLength, sha256: hash(bytes) })),
  }));
  const readBytes = vi.fn(async (path: string) => {
    if (faults.unreadable?.includes(path)) throw new Error('Controlled unavailable file');
    return files[path];
  });
  const revision = await openExplodedPreview({
    entries: Object.entries(files).filter(([path]) => !faults.missing?.includes(path)).map(([path, bytes]) => ({ path, sizeBytes: bytes.byteLength })),
    readBytes,
  });
  return { revision, readBytes };
}
function resource(revision: Awaited<ReturnType<typeof open>>['revision'], kind: PlcResource['kind'], name: string, owningName?: string): PlcResource {
  const resources = revision.parseResult.data!.resources;
  const item = resources.find(item => item.kind !== 'rung' && item.kind === kind && item.data.name === name
    && (!owningName || resources.some(owner => owner.kind !== 'rung' && owner.id === item.ownerId && owner.data.name === owningName)));
  if (!item) throw new Error('Missing controlled resource ' + kind + '/' + name);
  return item;
}

describe('captured unavailable-counterpart boundaries', () => {
  let helper: typeof import('../../src/diff/preview-counterparts');
  beforeAll(async () => { helper = await vi.importActual('../../src/diff/preview-counterparts'); });

  it.each(['malformed', 'unreadable', 'missing'])('retains uncertainty for %s routine XML in the same established owner', async mode => {
    const path = routine('P', 'Unknown');
    const previous = await open({ ...base(), [path]: mode === 'malformed' ? '<Routine' : rll('Unknown') },
      { ...(mode === 'unreadable' ? { unreadable: [path] } : {}), ...(mode === 'missing' ? { missing: [path] } : {}) });
    const current = await open({ ...base(), [routine('P', 'New')]: rll('New') });
    expect(helper.unknownPreviewCounterpart(previous.revision, current.revision, resource(current.revision, 'routine', 'New', 'P'))).toBe(true);
  });

  it('does not let another known owner or family hide a routine counterpart', async () => {
    const previous = await open({ ...base(), [owner('Q')]: program('Q'), [routine('P', 'Unknown')]: '<Routine',
      [root + '/Tags/Unknown.xml']: '<Tag' });
    const current = await open({ ...base(), [owner('Q')]: program('Q'), [routine('Q', 'New')]: rll('New') });
    expect(helper.unknownPreviewCounterpart(previous.revision, current.revision, resource(current.revision, 'routine', 'New', 'Q'))).toBe(false);
  });

  it('keeps same-named program and AOI owner namespaces separate', async () => {
    const previous = await open({ ...base(), [aoi('P')]: '<AddOnInstructionDefinition Name="P"><Routines/></AddOnInstructionDefinition>',
      [root + '/AddOnInstructionDefinitions/P/Routines/Unknown.xml']: '<Routine' });
    const current = await open({ ...base(), [routine('P', 'New')]: rll('New') });
    expect(helper.unknownPreviewCounterpart(previous.revision, current.revision, resource(current.revision, 'routine', 'New', 'P'))).toBe(false);
  });

  it('uses safely parsed routine names when a declared ST sidecar is unavailable', async () => {
    const path = routine('P', 'Old'), sidecar = path.replace('.xml', '.st');
    const previous = await open({ ...base(), [path]: '<Routine Name="Old" Type="ST"><STContent/></Routine>', [sidecar]: 'Output := 1;' }, { missing: [sidecar] });
    const current = await open({ ...base(), [routine('P', 'New')]: rll('New') });
    expect(openedPreviewStates.get(previous.revision)!.assembly!.files.has(path)).toBe(true);
    expect(helper.unknownPreviewCounterpart(previous.revision, current.revision, resource(current.revision, 'routine', 'New', 'P'))).toBe(false);
  });

  it('limits an unavailable parsed XML root to its safely established native name', async () => {
    const path = routine('P', 'NoBody'), sidecar = routine('P', 'Old Name').replace('.xml', '.st');
    const previous = await open({ ...base(), [path]: '<Routine Name="Old&#x20;Name" Type="ST"><STContent/></Routine>',
      [sidecar]: 'Output := 1;' }, { missing: [sidecar] });
    const current = await open({ ...base(), [routine('P', 'New')]: rll('New'), [routine('P', 'Old')]: rll('Old Name') });
    expect(previous.revision.availability.find(entry => entry.path === path)?.state).toBe('unavailable');
    expect(openedPreviewStates.get(previous.revision)!.assembly!.files.has(path)).toBe(true);
    expect(helper.unknownPreviewCounterpart(previous.revision, current.revision, resource(current.revision, 'routine', 'New', 'P'))).toBe(false);
    expect(helper.unknownPreviewCounterpart(previous.revision, current.revision, resource(current.revision, 'routine', 'Old Name', 'P'))).toBe(true);
  });

  it('does not infer an expected PLC root from a safely parsed different root kind', async () => {
    const previous = await open({ ...base(), [routine('P', 'Other')]: '<FutureRoutine Name="New"/>' });
    const current = await open({ ...base(), [routine('P', 'New')]: rll('New') });
    expect(helper.unknownPreviewCounterpart(previous.revision, current.revision, resource(current.revision, 'routine', 'New', 'P'))).toBe(false);
  });

  it('treats a missing owner descriptor as unknown identity instead of using its directory name as a PLC name', async () => {
    const values = { ...base(), [routine('P', 'Unknown')]: '<Routine' }; delete values[owner('P')];
    const previous = await open(values);
    const current = await open({ ...base(), [owner('Q')]: program('Q'), [routine('Q', 'New')]: rll('New') });
    expect(helper.unknownPreviewCounterpart(previous.revision, current.revision, resource(current.revision, 'routine', 'New', 'Q'))).toBe(true);
    expect(helper.unknownPreviewCounterpart(previous.revision, current.revision, resource(current.revision, 'program', 'Q'))).toBe(true);
  });

  it('limits failed-owner children to an already parsed semantic owner name', async () => {
    const previous = await open({ ...base(), [owner('P')]: '<Program Name="P"/>', [routine('P', 'Unknown')]: '<Routine' });
    const current = await open({ ...base(), [owner('Q')]: program('Q'), [routine('Q', 'New')]: rll('New'), [routine('P', 'New')]: rll('New') });
    expect(openedPreviewStates.get(previous.revision)!.assembly!.files.has(owner('P'))).toBe(true);
    expect(helper.unknownPreviewCounterpart(previous.revision, current.revision, resource(current.revision, 'routine', 'New', 'Q'))).toBe(false);
    expect(helper.unknownPreviewCounterpart(previous.revision, current.revision, resource(current.revision, 'routine', 'New', 'P'))).toBe(true);
  });

  it('uses semantic owner names across different physical directories', async () => {
    const previous = await open({ ...base(), [owner('P')]: program('Semantic'), [routine('P', 'Unknown')]: '<Routine' });
    const current = await open({ ...base(), [owner('Q')]: program('Semantic'), [routine('Q', 'New')]: rll('New') });
    expect(helper.unknownPreviewCounterpart(previous.revision, current.revision, resource(current.revision, 'routine', 'New', 'Semantic'))).toBe(true);
  });

  it.each([
    ['tag', 'Tags', '<Tag Name="New" DataType="DINT"/>'],
    ['dataType', 'DataTypes', '<DataType Name="New"><Members/></DataType>'],
    ['module', 'Modules', '<Module Name="New"/>'],
  ] as const)('limits unknown controller %s entries to their own family', async (kind, family, currentXml) => {
    const previous = await open({ ...base(), [root + '/' + family + '/Unknown.xml']: '<Broken' });
    const current = await open({ ...base(), [root + '/' + family + '/New.xml']: currentXml, [routine('P', 'New')]: rll('New') });
    expect(helper.unknownPreviewCounterpart(previous.revision, current.revision, resource(current.revision, kind, 'New'))).toBe(true);
    expect(helper.unknownPreviewCounterpart(previous.revision, current.revision, resource(current.revision, 'routine', 'New', 'P'))).toBe(false);
  });

  it('does not cross controller and program tag namespaces', async () => {
    const previous = await open({ ...base(), [root + '/Tags/Unknown.xml']: '<Tag' });
    const current = await open({ ...base(), [root + '/Programs/P/Tags/New.xml']: '<Tag Name="New" DataType="DINT"/>' });
    expect(helper.unknownPreviewCounterpart(previous.revision, current.revision, resource(current.revision, 'tag', 'New', 'P'))).toBe(false);
  });

  it('conservatively handles a failed captured root', async () => {
    const previous = await open({ ...base(), [skeleton]: '<RSLogix5000Content' });
    const current = await open({ ...base(), [routine('P', 'New')]: rll('New') });
    expect(helper.unknownPreviewCounterpart(previous.revision, current.revision, resource(current.revision, 'routine', 'New', 'P'))).toBe(true);
    expect(helper.unknownPreviewTaskCounterpart(previous.revision, 'New')).toBe(true);
  });

  it('uses only retained captures and headers, without reparsing or supplier I/O', async () => {
    const previous = await open({ ...base(), [routine('P', 'Unknown')]: '<Routine' });
    const current = await open({ ...base(), [routine('P', 'New')]: rll('New') });
    const reads = previous.readBytes.mock.calls.length + current.readBytes.mock.calls.length;
    const decode = vi.spyOn(xml, 'readXml');
    try {
      expect(helper.unknownPreviewCounterpart(previous.revision, current.revision, resource(current.revision, 'routine', 'New', 'P'))).toBe(true);
      expect(previous.readBytes.mock.calls.length + current.readBytes.mock.calls.length).toBe(reads);
      expect(decode).not.toHaveBeenCalled();
    } finally { decode.mockRestore(); }
  });

  it('checks unknown controller tasks without inventing task PlcResources', async () => {
    const previous = await open({ ...base(), [root + '/Tasks/Unknown.xml']: '<Task' });
    expect(helper.unknownPreviewTaskCounterpart(previous.revision, 'New')).toBe(true);
    const unrelated = await open({ ...base(), [routine('P', 'Unknown')]: '<Routine' });
    expect(helper.unknownPreviewTaskCounterpart(unrelated.revision, 'New')).toBe(false);
  });
});

describe('scoped API unknown counterpart integration', () => {
  it.each(['added', 'removed'] as const)('does not certify a routine %s through unavailable same-owner XML', async status => {
    const unknown = await open({ ...base(), [routine('P', 'Unknown')]: '<Routine' });
    const known = await open({ ...base(), [routine('P', 'New')]: rll('New') });
    const comparison = status === 'added'
      ? compareExplodedPreviews(unknown.revision, known.revision, [{ path: routine('P', 'New'), status }])
      : compareExplodedPreviews(known.revision, unknown.revision, [{ path: routine('P', 'New'), status }]);
    const subject = comparison.subjects[0];
    expect(subject.state).toBe('unavailable');
    expect(subject.typed).toBeUndefined();
    expect(subject.entries.some(entry => entry.state === 'added' || entry.state === 'removed')).toBe(false);
    expect(subject.routines).toEqual([]);
  });

  it('keeps an independently established owner available beside unknown XML', async () => {
    const previous = await open({ ...base(), [owner('Q')]: program('Q'), [routine('P', 'Unknown')]: '<Routine' });
    const current = await open({ ...base(), [owner('Q')]: program('Q'), [routine('Q', 'New')]: rll('New') });
    const subject = compareExplodedPreviews(previous.revision, current.revision, [{ path: routine('Q', 'New'), status: 'added' }]).subjects[0];
    expect(subject.state).toBe('changed');
    expect(subject.typed?.programs[0].routineDiffs[0]).toMatchObject({ kind: 'added', newRoutine: { name: 'New' } });
  });

  it('does not broaden a missing named ST body to a different new routine', async () => {
    const oldPath = routine('P', 'Old'), sidecar = oldPath.replace('.xml', '.st');
    const previous = await open({ ...base(), [oldPath]: '<Routine Name="Old" Type="ST"><STContent/></Routine>', [sidecar]: 'Old := 1;' }, { missing: [sidecar] });
    const current = await open({ ...base(), [routine('P', 'New')]: rll('New') });
    const subject = compareExplodedPreviews(previous.revision, current.revision, [{ path: routine('P', 'New'), status: 'added' }]).subjects[0];
    expect(subject.state).toBe('changed');
    expect(subject.typed?.programs[0].routineDiffs[0]).toMatchObject({ kind: 'added', newRoutine: { name: 'New' } });
  });

  it('does not certify a controller tag addition through unknown tags XML', async () => {
    const path = root + '/Tags/New.xml';
    const previous = await open({ ...base(), [root + '/Tags/Unknown.xml']: '<Tag' });
    const current = await open({ ...base(), [path]: '<Tag Name="New" DataType="DINT"/>' });
    const subject = compareExplodedPreviews(previous.revision, current.revision, [{ path, status: 'added' }]).subjects[0];
    expect(subject.state).toBe('unavailable');
    expect(subject.typed).toBeUndefined();
  });

  it('does not certify a task addition through unknown task XML', async () => {
    const path = root + '/Tasks/New.xml';
    const previous = await open({ ...base(), [root + '/Tasks/Unknown.xml']: '<Task' });
    const current = await open({ ...base(), [path]: '<Task Name="New" Type="Continuous"/>' });
    const subject = compareExplodedPreviews(previous.revision, current.revision, [{ path, status: 'added' }]).subjects[0];
    expect(subject.state).toBe('unavailable');
    expect(subject.typed).toBeUndefined();
  });
});

const opaque = (kind: string, name = 'New') => '<EncodedData Name="' + name + '" EncodedType="' + kind + '" EncryptionConfig="7">protected</EncodedData>';
const opaqueCases = [
  { kind: 'routine', encoded: 'Routine', previousPath: routine('P', 'Protected'), path: routine('P', 'New'), xml: rll('New'),
    otherPath: routine('P', 'Other'), otherXml: rll('Other'), owner: 'P' },
  { kind: 'tag', encoded: 'Tag', previousPath: root + '/Tags/Protected.xml', path: root + '/Tags/New.xml', xml: '<Tag Name="New" DataType="DINT"/>',
    otherPath: root + '/Tags/Other.xml', otherXml: '<Tag Name="Other" DataType="DINT"/>' },
  { kind: 'dataType', encoded: 'DataType', previousPath: root + '/DataTypes/Protected.xml', path: root + '/DataTypes/New.xml', xml: '<DataType Name="New"><Members/></DataType>',
    otherPath: root + '/DataTypes/Other.xml', otherXml: '<DataType Name="Other"><Members/></DataType>' },
  { kind: 'module', encoded: 'Module', previousPath: root + '/Modules/Protected.xml', path: root + '/Modules/New.xml', xml: '<Module Name="New"/>',
    otherPath: root + '/Modules/Other.xml', otherXml: '<Module Name="Other"/>' },
  { kind: 'program', encoded: 'Program', previousPath: owner('P'), path: owner('New'), xml: program('New'),
    otherPath: owner('Other'), otherXml: program('Other') },
  { kind: 'aoi', encoded: 'AddOnInstructionDefinition', previousPath: aoi('Protected'), path: aoi('New'),
    xml: '<AddOnInstructionDefinition Name="New"><Parameters/><LocalTags/><Routines/></AddOnInstructionDefinition>',
    otherPath: aoi('Other'), otherXml: '<AddOnInstructionDefinition Name="Other"><Parameters/><LocalTags/><Routines/></AddOnInstructionDefinition>' },
] as const;

describe('protected roots with partial file availability', () => {
  it.each(opaqueCases)('narrows an opaque $kind to its captured EncodedType, native name and owner', async test => {
    const previous = await open({ ...base(), [test.previousPath]: opaque(test.encoded) });
    const current = await open({ ...base(), [test.path]: test.xml, [test.otherPath]: test.otherXml });
    expect(previous.revision.availability.find(entry => entry.path === test.previousPath)?.state).toBe('partial');
    expect(unknownPreviewCounterpart(previous.revision, current.revision,
      resource(current.revision, test.kind, 'New', 'owner' in test ? test.owner : undefined))).toBe(true);
    expect(unknownPreviewCounterpart(previous.revision, current.revision,
      resource(current.revision, test.kind, 'Other', 'owner' in test ? test.owner : undefined))).toBe(false);
  });

  it.each(opaqueCases)('does not certify a decoded $kind addition through protected counterpart bytes', async test => {
    const previous = await open({ ...base(), [test.previousPath]: opaque(test.encoded) });
    const current = await open({ ...base(), [test.path]: test.xml });
    const subject = compareExplodedPreviews(previous.revision, current.revision, [{ path: test.path, status: 'added' }]).subjects[0];
    expect(subject.state).toBe('unavailable');
    expect(subject.typed).toBeUndefined();
    expect(subject.entries.some(entry => entry.state === 'added' || entry.state === 'removed')).toBe(false);
  });

  it('keeps a protected owner body unknown while preserving its established name boundary', async () => {
    const previous = await open({ ...base(), [owner('P')]: opaque('Program', 'P') });
    const current = await open({ ...base(), [owner('Q')]: program('Q'),
      [routine('P', 'New')]: rll('New'), [routine('Q', 'New')]: rll('New') });
    expect(unknownPreviewCounterpart(previous.revision, current.revision, resource(current.revision, 'routine', 'New', 'P'))).toBe(true);
    expect(unknownPreviewCounterpart(previous.revision, current.revision, resource(current.revision, 'routine', 'New', 'Q'))).toBe(false);
  });

  it('narrows protected tasks without fabricating task resources', async () => {
    const previous = await open({ ...base(), [root + '/Tasks/Protected.xml']: opaque('Task') });
    expect(unknownPreviewTaskCounterpart(previous.revision, 'New')).toBe(true);
    expect(unknownPreviewTaskCounterpart(previous.revision, 'Other')).toBe(false);
  });
});

describe('foreign namespace headers', () => {
  it.each(['routine', 'program', 'encoded-owner'] as const)('does not treat a safely parsed foreign %s as a native counterpart namespace', async mode => {
    const path = mode === 'routine' ? routine('P', 'Foreign') : owner('P');
    const sidecar = routine('P', 'New').replace('.xml', '.st');
    const previous = await open(mode === 'routine'
      ? { ...base(), [path]: '<Routine xmlns="urn:vendor" Name="New" Type="ST"><STContent/></Routine>', [sidecar]: 'Output := 1;' }
      : { ...base(), [path]: mode === 'program'
        ? '<Program xmlns="urn:vendor" Name="P"><Routines/></Program>'
        : '<EncodedData xmlns="urn:vendor" Name="P" EncodedType="Program" EncryptionConfig="7">protected</EncodedData>',
        [routine('P', 'Unknown')]: '<Routine' },
    mode === 'routine' ? { missing: [sidecar] } : {});
    const current = await open({ ...base(), [routine('P', 'New')]: rll('New') });
    expect([...openedPreviewStates.get(previous.revision)!.assembly!.origins.values()]
      .some(origin => origin.path === path && origin.native.namespace === 'urn:vendor')).toBe(true);
    expect(unknownPreviewCounterpart(previous.revision, current.revision, resource(current.revision, 'routine', 'New', 'P'))).toBe(false);
  });

  it('does not let foreign protected routine headers conceal native routines', async () => {
    const previous = await open({ ...base(), [routine('P', 'Foreign')]: '<EncodedData xmlns="urn:vendor" Name="New" EncodedType="Routine" EncryptionConfig="7">protected</EncodedData>' });
    const current = await open({ ...base(), [routine('P', 'New')]: rll('New') });
    expect(unknownPreviewCounterpart(previous.revision, current.revision, resource(current.revision, 'routine', 'New', 'P'))).toBe(false);
  });

  it('keeps a new native routine inspectable beside a known foreign owner', async () => {
    const previous = await open({ ...base(), [owner('P')]: '<Program xmlns="urn:vendor" Name="P"><Routines/></Program>',
      [routine('P', 'Unknown')]: '<Routine' });
    const current = await open({ ...base(), [routine('P', 'New')]: rll('New') });
    const subject = compareExplodedPreviews(previous.revision, current.revision, [{ path: routine('P', 'New'), status: 'added' }]).subjects[0];
    expect(subject.state).toBe('changed');
    expect(subject.typed?.programs[0].routineDiffs[0]).toMatchObject({ kind: 'added', newRoutine: { name: 'New' } });
  });
});

describe('foreign protected context does not remove native comparison data', () => {
  it.each(['Routine', 'Program'] as const)('retains a native routine addition beside a foreign protected %s', async kind => {
    const path = kind === 'Routine' ? routine('P', 'Foreign') : owner('P');
    const previous = await open({ ...base(), [path]: '<EncodedData xmlns="urn:vendor" Name="' + (kind === 'Routine' ? 'New' : 'P')
      + '" EncodedType="' + kind + '" EncryptionConfig="7">protected</EncodedData>' });
    const current = await open({ ...base(), [routine('P', 'New')]: rll('New') });
    const subject = compareExplodedPreviews(previous.revision, current.revision, [{ path: routine('P', 'New'), status: 'added' }]).subjects[0];
    expect(subject.state).toBe('changed');
    expect(subject.typed?.programs[0].routineDiffs[0]).toMatchObject({ kind: 'added', newRoutine: { name: 'New' } });
  });
});

const unnamedNativeCases = opaqueCases.flatMap(test => (['omitted', 'empty'] as const).flatMap(name =>
  [false, true].map(reverse => ({ ...test, name, reverse }))));
const withoutName = (xml: string, name: 'omitted' | 'empty') => xml.replace(' Name="New"', name === 'empty' ? ' Name=""' : '');

describe('readable native declarations without source names', () => {
  it.each(unnamedNativeCases)('does not prove a $kind addition/removal through a $name native name: reverse=$reverse', async test => {
    const unnamedXml = withoutName(test.xml, test.name);
    const unnamed = await open({ ...base(), [test.previousPath]: unnamedXml });
    const named = await open({ ...base(), [test.path]: test.xml });
    expect(unnamed.revision.integrity.status).toBe('valid');
    expect(named.revision.integrity.status).toBe('valid');
    expect(unnamed.revision.parseResult.success).toBe(true);
    expect(unnamed.revision.readRaw(test.previousPath)).toEqual(encode(unnamedXml));
    const origins = openedPreviewStates.get(unnamed.revision)!.assembly!.origins;
    const rootHeader = [...origins.values()].find(origin => origin.path === test.previousPath)!;
    expect(rootHeader.native.namespace).toBe('');
    expect(rootHeader.native.attributes.Name).toBe(test.name === 'empty' ? '' : undefined);
    const reads = unnamed.readBytes.mock.calls.length + named.readBytes.mock.calls.length;
    const subject = compareExplodedPreviews(test.reverse ? named.revision : unnamed.revision,
      test.reverse ? unnamed.revision : named.revision, [{ path: test.path, status: test.reverse ? 'removed' : 'added' }]).subjects[0];
    expect.soft(subject.state).toBe('unavailable');
    expect.soft(subject.typed).toBeUndefined();
    expect.soft(subject.entries.some(entry => entry.state === 'added' || entry.state === 'removed')).toBe(false);
    expect(unknownPreviewCounterpart(unnamed.revision, named.revision,
      resource(named.revision, test.kind, 'New', 'owner' in test ? test.owner : undefined))).toBe(true);
    expect(unnamed.readBytes.mock.calls.length + named.readBytes.mock.calls.length).toBe(reads);
  });

  it.each(unnamedNativeCases)('keeps a known foreign $kind independent despite a $name name: reverse=$reverse', async test => {
    const foreignXml = withoutName(test.xml, test.name).replace(/^<(\w+)/, '<$1 xmlns="urn:foreign"');
    const foreign = await open({ ...base(), [test.previousPath]: foreignXml });
    const named = await open({ ...base(), [test.path]: test.xml });
    expect(foreign.revision.integrity.status).toBe('valid');
    expect(foreign.revision.readRaw(test.previousPath)).toEqual(encode(foreignXml));
    expect(unknownPreviewCounterpart(foreign.revision, named.revision,
      resource(named.revision, test.kind, 'New', 'owner' in test ? test.owner : undefined))).toBe(false);
    const subject = compareExplodedPreviews(test.reverse ? named.revision : foreign.revision,
      test.reverse ? foreign.revision : named.revision, [{ path: test.path, status: test.reverse ? 'removed' : 'added' }]).subjects[0];
    expect(subject.state).toBe('changed');
    expect(subject.entries.some(entry => entry.state === (test.reverse ? 'removed' : 'added'))).toBe(true);
  });

  it.each((['omitted', 'empty'] as const).flatMap(name => [false, true].map(reverse => ({ name, reverse }))))('limits $name source identities to their family and established owner: reverse=$reverse', async ({ name, reverse }) => {
    const otherOwner = owner('Q'), candidate = routine('Q', 'New'), tag = `${root}/Programs/P/Tags/New.xml`;
    const unnamed = await open({ ...base(), [otherOwner]: program('Q'),
      [routine('P', 'Unknown')]: withoutName(rll('New'), name),
      [`${root}/DataTypes/Unknown.xml`]: withoutName('<DataType Name="New"><Members/></DataType>', name) });
    const named = await open({ ...base(), [otherOwner]: program('Q'), [candidate]: rll('New'), [tag]: '<Tag Name="New" DataType="DINT"/>' });
    for (const target of [resource(named.revision, 'routine', 'New', 'Q'), resource(named.revision, 'tag', 'New', 'P')]) {
      expect(unknownPreviewCounterpart(unnamed.revision, named.revision, target)).toBe(false);
    }
    const comparison = compareExplodedPreviews(reverse ? named.revision : unnamed.revision,
      reverse ? unnamed.revision : named.revision, [candidate, tag].map(path => ({ path, status: reverse ? 'removed' as const : 'added' as const })));
    expect(comparison.subjects.map(subject => subject.state)).toEqual(['changed', 'changed']);
  });

  it.each((['omitted', 'empty'] as const).flatMap(name => [false, true].map(reverse => ({ name, reverse }))))('does not prove Task absence through a $name native name: reverse=$reverse', async ({ name, reverse }) => {
    const path = `${root}/Tasks/New.xml`, unknownPath = `${root}/Tasks/Unknown.xml`, task = '<Task Name="New" Type="CONTINUOUS"/>';
    const unnamed = await open({ ...base(), [unknownPath]: withoutName(task, name) });
    const named = await open({ ...base(), [path]: task });
    expect(unnamed.revision.integrity.status).toBe('valid');
    expect(unnamed.revision.readRaw(unknownPath)).toEqual(encode(withoutName(task, name)));
    const subject = compareExplodedPreviews(reverse ? named.revision : unnamed.revision,
      reverse ? unnamed.revision : named.revision, [{ path, status: reverse ? 'removed' : 'added' }]).subjects[0];
    expect.soft(subject.state).toBe('unavailable');
    expect.soft(subject.typed).toBeUndefined();
    expect(unknownPreviewTaskCounterpart(unnamed.revision, 'New')).toBe(true);
  });

  it.each(['foreign Task', 'different root'] as const)('keeps %s independent of a native task addition', async mode => {
    const unknownPath = `${root}/Tasks/Unknown.xml`, path = `${root}/Tasks/New.xml`;
    const previous = await open({ ...base(), [unknownPath]: mode === 'foreign Task' ? '<Task xmlns="urn:foreign" Type="CONTINUOUS"/>' : '<Tag DataType="DINT"/>' });
    const current = await open({ ...base(), [path]: '<Task Name="New" Type="CONTINUOUS"/>' });
    expect(unknownPreviewTaskCounterpart(previous.revision, 'New')).toBe(false);
    expect(compareExplodedPreviews(previous.revision, current.revision, [{ path, status: 'added' }]).subjects[0].state).toBe('changed');
  });

  it('preserves a known captured owner name when the normalized display name differs', async () => {
    const previous = await open({ ...base(), [routine('P', 'Unknown')]: withoutName(rll('New'), 'omitted') });
    const current = await open({ ...base(), [owner('Q')]: program('Q'), [routine('Q', 'New')]: rll('New') });
    const normalized = resource(previous.revision, 'program', 'P');
    if (normalized.kind !== 'program') throw new Error('Expected controlled program');
    normalized.data.name = 'Q';
    expect(unknownPreviewCounterpart(previous.revision, current.revision, resource(current.revision, 'routine', 'New', 'Q'))).toBe(false);
  });

  it('uses captured native names without reparsing or supplier reads', async () => {
    const previous = await open({ ...base(), [routine('P', 'Unknown')]: withoutName(rll('New'), 'empty') });
    const current = await open({ ...base(), [routine('P', 'New')]: rll('New') });
    const reads = previous.readBytes.mock.calls.length + current.readBytes.mock.calls.length;
    const decode = vi.spyOn(xml, 'readXml');
    try {
      expect(unknownPreviewCounterpart(previous.revision, current.revision, resource(current.revision, 'routine', 'New', 'P'))).toBe(true);
      expect(previous.readBytes.mock.calls.length + current.readBytes.mock.calls.length).toBe(reads);
      expect(decode).not.toHaveBeenCalled();
    } finally { decode.mockRestore(); }
  });
});
