import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { openExplodedPreview } from '../../src';
import { parseDocumentString } from '../../src/parsers';
import { diffParsedDocuments } from '../../src/diff/diffParsedDocuments';
import type { L5XDiff } from '../../src/diff/types';
import { sourceNamespaces } from '../../src/diff/nativeComparisonView';

const envelope = (content: string) => `<RSLogix5000Content TargetType="Controller" TargetName="C"><Controller Name="C">${content}</Controller></RSLogix5000Content>`;
const program = (content: string) => `<Programs><Program Name="P">${content}</Program></Programs>`;
const aoi = (content: string) => `<AddOnInstructionDefinitions><AddOnInstructionDefinition Name="A">${content}</AddOnInstructionDefinition></AddOnInstructionDefinitions>`;
const rll = '<RLLContent><Rung Number="0" Type="N"><Text>NOP();</Text></Rung></RLLContent>';
const entries = [
  { label: 'controller tag', wrap: (entry: string) => `<Tags>${entry}</Tags>`, entry: (attrs: string) => `<Tag ${attrs} DataType="DINT"/>`, changes: (diff: L5XDiff) => diff.tags },
  { label: 'data type', wrap: (entry: string) => `<DataTypes>${entry}</DataTypes>`, entry: (attrs: string) => `<DataType ${attrs}><Members/></DataType>`, changes: (diff: L5XDiff) => diff.dataTypes },
  { label: 'module', wrap: (entry: string) => `<Modules>${entry}</Modules>`, entry: (attrs: string) => `<Module ${attrs}/>`, changes: (diff: L5XDiff) => diff.modules },
  { label: 'task', wrap: (entry: string) => `<Tasks>${entry}</Tasks>`, entry: (attrs: string) => `<Task ${attrs} Type="CONTINUOUS"/>`, changes: (diff: L5XDiff) => diff.tasks },
  { label: 'program', wrap: (entry: string) => `<Programs>${entry}</Programs>`, entry: (attrs: string) => `<Program ${attrs}><Tags/><Routines/></Program>`, changes: (diff: L5XDiff) => diff.programs },
  { label: 'AOI', wrap: (entry: string) => `<AddOnInstructionDefinitions>${entry}</AddOnInstructionDefinitions>`, entry: (attrs: string) => `<AddOnInstructionDefinition ${attrs}><Parameters/><LocalTags/><Routines/></AddOnInstructionDefinition>`, changes: (diff: L5XDiff) => diff.aois },
  { label: 'program tag', wrap: (entry: string) => program(`<Tags>${entry}</Tags><Routines/>`), entry: (attrs: string) => `<Tag ${attrs} DataType="DINT"/>`, changes: (diff: L5XDiff) => diff.programs.flatMap(owner => owner.tagDiffs) },
  { label: 'program routine', wrap: (entry: string) => program(`<Routines>${entry}</Routines>`), entry: (attrs: string) => `<Routine ${attrs} Type="RLL">${rll}</Routine>`, changes: (diff: L5XDiff) => diff.programs.flatMap(owner => owner.routineDiffs) },
  { label: 'AOI routine', wrap: (entry: string) => aoi(`<Routines>${entry}</Routines>`), entry: (attrs: string) => `<Routine ${attrs} Type="RLL">${rll}</Routine>`, changes: (diff: L5XDiff) => diff.aois.flatMap(owner => owner.routineDiffs ?? []) },
  { label: 'program parameter', wrap: (entry: string) => program(`<Parameters>${entry}</Parameters><Routines/>`), entry: (attrs: string) => `<Parameter ${attrs} DataType="DINT" Usage="Input"/>`, changes: (diff: L5XDiff) => diff.programs.flatMap(owner => owner.parameterDiffs ?? []) },
  { label: 'program local', wrap: (entry: string) => program(`<LocalTags>${entry}</LocalTags><Routines/>`), entry: (attrs: string) => `<LocalTag ${attrs} DataType="DINT"/>`, changes: (diff: L5XDiff) => diff.programs.flatMap(owner => owner.localTagDiffs ?? []) },
  { label: 'UDT member', wrap: (entry: string) => `<DataTypes><DataType Name="T"><Members>${entry}</Members></DataType></DataTypes>`, entry: (attrs: string) => `<Member ${attrs} DataType="DINT"/>`, changes: (diff: L5XDiff) => diff.dataTypes.flatMap(owner => owner.memberDiffs) },
];
function parsed(content: string) {
  const result = parseDocumentString(envelope(content), 'l5x');
  expect(result.success).toBe(true);
  return result;
}
function compare(previous: ReturnType<typeof parsed>, current: ReturnType<typeof parsed>) {
  return diffParsedDocuments({ state: 'present', parseResult: previous }, { state: 'present', parseResult: current });
}

describe('source-aware native document comparison views', () => {
  it.each(entries.flatMap(test => [false, true].map(reverse => ({ ...test, reverse }))))('excludes a proven foreign unnamed $label without hiding a native counterpart: reverse=$reverse', test => {
    const foreign = parsed(test.wrap(test.entry('xmlns="urn:foreign"'))), native = parsed(test.wrap(test.entry('Name="New"')));
    const before = JSON.stringify([foreign.data, native.data]);
    const result = test.reverse ? compare(native, foreign) : compare(foreign, native);
    expect(test.changes(result.typed!)).toMatchObject([{ name: 'New', kind: test.reverse ? 'removed' : 'added' }]);
    expect(result.typed?.correspondence).toBeUndefined();
    for (const change of result.typed!.programs) {
      if (change.oldProgram) expect((test.reverse ? native : foreign).data!.resources.some(resource => resource.data === change.oldProgram)).toBe(true);
      if (change.newProgram) expect((test.reverse ? foreign : native).data!.resources.some(resource => resource.data === change.newProgram)).toBe(true);
    }
    for (const change of result.typed!.aois) {
      if (change.oldAOI) expect((test.reverse ? native : foreign).data!.resources.some(resource => resource.data === change.oldAOI)).toBe(true);
      if (change.newAOI) expect((test.reverse ? foreign : native).data!.resources.some(resource => resource.data === change.newAOI)).toBe(true);
    }
    for (const change of result.typed!.dataTypes) {
      if (change.oldDataType) expect((test.reverse ? native : foreign).data!.resources.some(resource => resource.data === change.oldDataType)).toBe(true);
      if (change.newDataType) expect((test.reverse ? foreign : native).data!.resources.some(resource => resource.data === change.newDataType)).toBe(true);
    }
    expect(JSON.stringify([foreign.data, native.data])).toBe(before);
  });

  it.each(['Parameters', 'LocalTags'])('filters foreign AOI %s while retaining complete original owner objects', collection => {
    const element = collection === 'Parameters' ? 'Parameter' : 'LocalTag';
    const entry = (attributes: string) => `<${element} ${attributes} DataType="DINT" Usage="Input"/>`;
    const previous = parsed(aoi(`<${collection}>${entry('xmlns="urn:foreign"')}</${collection}>`));
    const current = parsed(aoi(`<${collection}>${entry('Name="New"')}</${collection}>`));
    const result = compare(previous, current), change = result.typed!.aois[0];
    expect(collection === 'Parameters' ? change.parameterSummary : change.localTagSummary).toEqual({ added: 1, removed: 0, modified: 0 });
    expect(change.oldAOI).toBe(previous.data!.resources.find(resource => resource.kind === 'aoi')!.data);
    expect(change.newAOI).toBe(current.data!.resources.find(resource => resource.kind === 'aoi')!.data);
    expect(change.oldAOI?.[collection === 'Parameters' ? 'parameters' : 'localTags']).toHaveLength(1);
    expect(result.typed?.correspondence).toBeUndefined();
  });

  it.each([false, true])('respects inherited namespaces and an explicit empty reset for nested declarations: reset=%s', reset => {
    const previous = parsed(`<DataTypes><DataType Name="T"><Members xmlns="urn:foreign"><Member${reset ? ' xmlns=""' : ''} DataType="DINT"/></Members></DataType></DataTypes>`);
    const current = parsed('<DataTypes><DataType Name="T"><Members><Member Name="New" DataType="DINT"/></Members></DataType></DataTypes>');
    const result = compare(previous, current);
    if (reset) {
      expect(result.typed?.dataTypes).toEqual([]);
      expect(result.typed?.correspondence).toContainEqual(expect.objectContaining({ collection: 'members', reason: 'missing-key' }));
    } else expect(result.typed?.dataTypes[0].memberDiffs).toMatchObject([{ name: 'New', kind: 'added' }]);
  });

  it('does not recover native ownership through a foreign program even when a routine resets its namespace', () => {
    const previous = parsed(`<Programs><Program xmlns="urn:foreign" Name="P"><Routines xmlns=""><Routine Name="New" Type="RLL">${rll}</Routine></Routines></Program></Programs>`);
    const current = parsed(program(`<Routines><Routine Name="New" Type="RLL">${rll}</Routine></Routines>`));
    const result = compare(previous, current);
    expect(result.typed?.programs).toMatchObject([{ name: 'P', kind: 'added', routineDiffs: [{ name: 'New', kind: 'added' }] }]);
    expect(result.typed?.programs[0].newProgram).toBe(current.data!.resources.find(resource => resource.kind === 'program')!.data);
    expect(previous.data!.resources.some(resource => resource.kind === 'program' && resource.data.name === 'P')).toBe(true);
    const child = previous.data!.resources.find(resource => resource.kind === 'routine')!, namespaces = sourceNamespaces(previous.data!);
    expect(namespaces.foreign(child.sourcePath)).toBe(false);
    expect(namespaces.resourceForeign(child)).toBe(true);
  });

  it.each([
    { kind: 'program', previous: `<Programs><Program><Routines><Routine xmlns="urn:foreign" Name="Hidden" Type="RLL">${rll}</Routine></Routines></Program></Programs>`, current: program('<Routines/>') },
    { kind: 'aoi', previous: `<AddOnInstructionDefinitions><AddOnInstructionDefinition><Routines><Routine xmlns="urn:foreign" Name="Hidden" Type="RLL">${rll}</Routine></Routines></AddOnInstructionDefinition></AddOnInstructionDefinitions>`, current: aoi('<Routines/>') },
    { kind: 'dataType', previous: '<DataTypes><DataType><Members><Member xmlns="urn:foreign" DataType="DINT"/></Members></DataType></DataTypes>', current: '<DataTypes><DataType Name="T"><Members/></DataType></DataTypes>' },
  ])('restores the original $kind in missing-key correspondence after filtering its children', test => {
    const previous = parsed(test.previous), current = parsed(test.current), original = previous.data!.resources.find(resource => resource.kind === test.kind)!.data;
    const result = compare(previous, current);
    expect(result.typed?.correspondence?.some(issue => issue.oldItems.includes(original as never))).toBe(true);
    expect(result.typed?.correspondence?.flatMap(issue => issue.oldItems).every(item => previous.data!.resources.some(resource => resource.data === item))).toBe(true);
  });

  it.each(['missing', 'duplicate'] as const)('keeps unnamed evidence conservative when source headers are %s', mode => {
    const previous = parsed('<Tags><Tag xmlns="urn:foreign" DataType="DINT"/></Tags>'), current = parsed('<Tags><Tag Name="New" DataType="DINT"/></Tags>');
    if (mode === 'missing') delete previous.data!.sourceElements;
    else previous.data!.sourceElements!.push({ ...previous.data!.sourceElements!.find(header => header.name === 'Tag')! });
    const result = compare(previous, current);
    expect(result.typed?.tags).toEqual([]);
    expect(result.typed?.correspondence).toContainEqual(expect.objectContaining({ collection: 'tags', reason: 'missing-key' }));
    const oldTag = previous.data!.resources.find(resource => resource.kind === 'tag')!.data;
    expect(result.typed?.correspondence?.some(issue => issue.oldItems.includes(oldTag as never))).toBe(true);
  });

  it('retains a foreign controller and its captured source while declining native comparison', () => {
    const previous = parsed('<Tags><Tag Name="Old" DataType="DINT"/></Tags>');
    const source = envelope('<Tags><Tag Name="New" DataType="DINT"/></Tags>').replace('<Controller ', '<Controller xmlns="urn:foreign" ');
    const current = parseDocumentString(source, 'l5x');
    expect(current.success).toBe(true);
    const before = JSON.stringify(current.data), originalController = current.data!.resources.find(resource => resource.kind === 'controller')!;
    const result = compare(previous, current);
    expect(result.typed).toBeUndefined();
    expect(result.coverage).toMatchObject({ typed: 'unavailable' });
    expect(result.coverage.limits).toContainEqual(expect.objectContaining({ code: 'UNAVAILABLE_RESOURCE_CONTENT', revision: 'current', sourcePath: originalController.sourcePath }));
    expect(current.data!.resources).toContain(originalController);
    expect(JSON.stringify(current.data)).toBe(before);
  });

  it('binds foreign nested declarations through captured producer-normalized attribute values', async () => {
    const root = 'RSLogix5000Content', options = `${root}/export-options.yaml`, skeleton = `${root}/${root}.xml`;
    const encode = (text: string) => new TextEncoder().encode(text), hash = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
    const open = async (member: string) => {
      const files: Record<string, Uint8Array> = {
        [options]: encode('schema_version: 2\nserialization_format: Xml\nxml_attribute_per_line: false\nomit_export_date: true\nunsafe_skip_dependency_check: false\n'),
        [skeleton]: encode(envelope(`<Tags/><Programs/><AddOnInstructionDefinitions/><DataTypes><DataType Name="T"><Members>${member}</Members></DataType></DataTypes>`)),
      };
      files['manifest.json'] = encode(JSON.stringify({ schemaVersion: 2, fixture: { testGenerated: true }, source: { path: 'Controlled.ACD', sizeBytes: 0, sha256: hash(new Uint8Array()) },
        generator: { helperVersion: 'controlled', vendorRevision: '923a9675a53637515c8a5088ff7eed41a9b3eb82', formatVersion: 2, configurationSha256: hash(files[options]) },
        files: Object.entries(files).map(([path, bytes]) => ({ path, sizeBytes: bytes.byteLength, sha256: hash(bytes) })) }));
      return openExplodedPreview({ entries: Object.entries(files).map(([path, bytes]) => ({ path, sizeBytes: bytes.byteLength })), readBytes: async path => files[path] });
    };
    const previous = await open('<Member xmlns="urn:foreign" Name="  Hidden  " DataType="DINT"/>'), current = await open('<Member Name="New" DataType="DINT"/>');
    expect(previous.parseResult.success).toBe(true);
    const type = previous.parseResult.data!.resources.find(resource => resource.kind === 'dataType')!;
    if (type.kind !== 'dataType') throw new Error('Controlled type missing');
    expect(type.data.members[0].name).toBe('Hidden');
    expect(previous.parseResult.data!.sourceElements!.find(header => header.name === 'Member')!.attributes.Name).toBe('  Hidden  ');
    const result = compare(previous.parseResult, current.parseResult);
    expect(result.typed?.dataTypes[0].memberDiffs).toMatchObject([{ name: 'New', kind: 'added' }]);
    expect(result.typed?.dataTypes[0].memberDiffs).toHaveLength(1);
  });
});
