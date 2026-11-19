import { createHash } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { compareExplodedPreviews, openExplodedPreview, type GitPreviewFileChange } from '../../src';

// Controlled full-directory captures. These files are not claimed as Studio exports.
const root = 'RSLogix5000Content', skeleton = `${root}/${root}.xml`, optionsPath = `${root}/export-options.yaml`;
const owner = `${root}/Programs/P/P.xml`, routine = `${root}/Programs/P/Routines/Logic.xml`, sidecar = routine.replace('.xml', '.st');
const aoi = `${root}/AddOnInstructionDefinitions/A/A.xml`;
const encode = (text: string) => new TextEncoder().encode(text);
const hash = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
const envelope = (content = '<Tasks/><Tags/><DataTypes/><Programs/><AddOnInstructionDefinitions/>') => `<RSLogix5000Content TargetType="Controller" TargetName="C" SoftwareRevision="34.01"><Controller Name="C">${content}</Controller></RSLogix5000Content>`;
const rll = (text: string, name = 'Logic', number = 0) => `<Routine Name="${name}" Type="RLL"><RLLContent><Rung Number="${number}" Type="N"><Text><![CDATA[${text}]]></Text></Rung></RLLContent></Routine>`;
const base = () => ({ [skeleton]: envelope(), [owner]: '<Program Name="P"><Routines/></Program>', [routine]: rll('XIC(Input)OTE(Output);') });
const file = (path: string, status: GitPreviewFileChange['status'] = 'modified', oldPath?: string): GitPreviewFileChange => ({ path, status, ...(oldPath ? { oldPath } : {}) });
function capture(values: Record<string, string>, missing?: string) {
  const files: Record<string, Uint8Array> = Object.fromEntries(Object.entries({ [optionsPath]: 'schema_version: 2\nserialization_format: Xml\nxml_attribute_per_line: false\nomit_export_date: true\nunsafe_skip_dependency_check: false\n', ...values }).map(([path, text]) => [path, encode(text)]));
  files['manifest.json'] = encode(JSON.stringify({ schemaVersion: 2, fixture: { testGenerated: true },
    source: { path: 'Controlled.ACD', sha256: hash(new Uint8Array()), sizeBytes: 0 },
    generator: { helperVersion: 'controlled', vendorRevision: '923a9675a53637515c8a5088ff7eed41a9b3eb82', formatVersion: 2, configurationSha256: hash(files[optionsPath]) },
    files: Object.entries(files).map(([path, bytes]) => ({ path, sizeBytes: bytes.byteLength, sha256: hash(bytes) })) }));
  const readBytes = vi.fn(async (path: string) => files[path]);
  return { files, source: { entries: Object.entries(files).filter(([path]) => path !== missing).map(([path, bytes]) => ({ path, sizeBytes: bytes.byteLength })), readBytes } };
}
async function pair(previous: Record<string, string>, current: Record<string, string>, files: readonly GitPreviewFileChange[], missing?: string) {
  const old = capture(previous), next = capture(current, missing);
  const previousRevision = await openExplodedPreview(old.source), currentRevision = await openExplodedPreview(next.source);
  return { comparison: compareExplodedPreviews(previousRevision, currentRevision, files), old, next, previousRevision, currentRevision };
}
const body = (revision: string) => ({ ...base(), [routine]: '<Routine Name="Logic" Type="ST"><STContent/></Routine>', [sidecar]: revision });

it('requires Git records and never uses global affected routines as the subject list', async () => {
  const unlisted = `${root}/Tags/Unlisted.xml`;
  const { comparison, previousRevision, currentRevision } = await pair({ ...base(), [unlisted]: '<Tag Name="Unlisted" DataType="DINT" Description="old"/>' },
    { ...base(), [routine]: rll('XIO(Input)OTE(Output);'), [unlisted]: '<Tag Name="Unlisted" DataType="DINT" Description="new"/>' }, [file(routine)]);
  expect(comparison.previous).toBe(previousRevision); expect(comparison.current).toBe(currentRevision);
  expect(comparison.subjects.map(subject => subject.file.path)).toEqual([routine]);
  expect(comparison.subjects[0].typed?.tags).toEqual([]);
  expect(comparison.subjects[0].typed?.programs[0].routineDiffs[0].rungDiffs?.[0]).toMatchObject({ oldRung: { raw: 'XIC(Input)OTE(Output);' }, newRung: { raw: 'XIO(Input)OTE(Output);' } });
  expect(currentRevision.parseResult.data!.resources.some(resource => resource.kind === 'tag' && resource.data.name === 'Unlisted')).toBe(true);
  expect(comparison).not.toHaveProperty('affectedRoutines');
});

it('resolves an ST-only edit through the unchanged complete descriptor and exact sidecar lines', async () => {
  const { comparison, next } = await pair(body('Output := 1;\n'), body('Output := 2;\n'), [file(sidecar)]);
  const subject = comparison.subjects[0], focus = subject.routines[0];
  expect(subject).toMatchObject({ state: 'changed', previous: { path: sidecar, evidence: { state: 'captured' } }, current: { path: sidecar, evidence: { state: 'captured' } } });
  expect(focus.diff.stDiff).toEqual({ oldText: 'Output := 1;\n', newText: 'Output := 2;\n' });
  expect(focus.previous?.owner.data.name).toBe('P'); expect(focus.current?.routine.data.name).toBe('Logic');
  expect(comparison.current.resolveSource({ resourceId: focus.current!.routine.id, field: 'stContent.0.text' })[0]).toMatchObject({ filePath: sidecar, line: 1 });
  const reads = next.source.readBytes.mock.calls.length;
  subject.current.owners.forEach(resource => comparison.current.resolveSource(resource.id));
  expect(next.source.readBytes).toHaveBeenCalledTimes(reads);
});

describe('direct source versus inherited FBD context', () => {
  const definition = (usage: string) => `<AddOnInstructionDefinition Name="A"><Parameters><Parameter Name="In" DataType="REAL" Usage="${usage}" Visible="true"/></Parameters></AddOnInstructionDefinition>`;
  const caller = '<Routine Name="Logic" Type="FBD"><FBDContent><Sheet Number="1"><AddOnInstruction ID="1" Name="A" Operand="Instance" X="10" Y="20"/></Sheet></FBDContent></Routine>';
  const project = (usage: string, formatting = '') => ({ ...base(), [aoi]: definition(usage), [routine]: caller + formatting });
  it('does not add an unchanged caller to AOI-file subjects', async () => {
    const { comparison } = await pair(project('Input'), project('Output'), [file(aoi)]);
    expect(comparison.subjects.map(subject => subject.file.path)).toEqual([aoi]);
    expect(comparison.subjects[0].typed?.aois[0]).toMatchObject({ name: 'A', oldAOI: { parameters: [{ usage: 'Input' }] }, newAOI: { parameters: [{ usage: 'Output' }] } });
  });
  it('keeps a formatting-only caller source-only despite changed inferred ports', async () => {
    const { comparison } = await pair(project('Input'), project('Output', '\n'), [file(aoi), file(routine)]);
    expect(comparison.subjects.map(subject => [subject.file.path, subject.state])).toEqual([[aoi, 'changed'], [routine, 'source-only']]);
    expect(comparison.subjects[1].routines).toEqual([]);
    const oldRoutine = comparison.previous.ownersOf(routine).find(resource => resource.kind === 'routine');
    const newRoutine = comparison.current.ownersOf(routine).find(resource => resource.kind === 'routine');
    expect(oldRoutine?.kind === 'routine' && oldRoutine.data.fbd).not.toEqual(newRoutine?.kind === 'routine' && newRoutine.data.fbd);
  });
});

it.each([
  ['formatting', (xml: string) => xml + '\n'],
  ['BOM', (xml: string) => '\uFEFF' + xml],
  ['unknown field', (xml: string) => xml.replace('<Routine ', '<Routine VendorField="changed" ')],
] as const)('retains a %s source-only file with empty supported typed edits', async (_label, mutate) => {
  const values = base(), { comparison } = await pair(values, { ...values, [routine]: mutate(values[routine]) }, [file(routine)]);
  expect(comparison.subjects[0]).toMatchObject({ state: 'source-only', source: { status: 'different', fidelity: 'bytes' }, routines: [] });
  expect(comparison.subjects[0].entries.some(entry => entry.previous?.kind === 'routine' && entry.current?.kind === 'routine')).toBe(true);
});

it('does not attribute a routine descriptor edit to a formatting-only ST sidecar', async () => {
  const previous = body('Output := 1;\n'), current = body('Output := 1;\r\n');
  previous[routine] = previous[routine].replace('<STContent', '<Description>old</Description><STContent');
  current[routine] = current[routine].replace('<STContent', '<Description>new</Description><STContent');
  const { comparison } = await pair(previous, current, [file(routine), file(sidecar)]);
  expect(comparison.subjects.map(subject => subject.state)).toEqual(['changed', 'source-only']);
  expect(comparison.subjects[0].routines[0].diff.propertyChanges).toEqual([{ property: 'description', oldValue: 'old', newValue: 'new' }]);
  expect(comparison.subjects[1].routines).toEqual([]);
});

it('retains changed protected payload bytes without invented typed body edits', async () => {
  const path = `${root}/Programs/P/Routines/Protected.xml`;
  const protectedBody = (text: string) => `<EncodedData Name="Hidden" EncodedType="Routine" EncryptionConfig="7">${text}</EncodedData>`;
  const { comparison } = await pair({ ...base(), [path]: protectedBody('old') }, { ...base(), [path]: protectedBody('new') }, [file(path)]);
  expect(comparison.subjects[0]).toMatchObject({ state: 'source-only', source: { status: 'different' }, routines: [] });
  expect(new TextDecoder().decode(comparison.current.readRaw(path))).toContain('>new</EncodedData>');
});

it('keeps a healthy changed routine comparable beside a malformed changed neighbor', async () => {
  const bad = routine.replace('Logic.xml', 'Bad.xml');
  const { comparison } = await pair({ ...base(), [bad]: rll('OTE(Output);', 'Bad') }, { ...base(), [routine]: rll('XIO(Input)OTE(Output);'), [bad]: '<Routine Name="Bad"' }, [file(bad), file(routine)]);
  expect(comparison.subjects.map(subject => [subject.file.path, subject.state])).toEqual([[bad, 'unavailable'], [routine, 'changed']]);
  expect(comparison.subjects[0].typed).toBeUndefined();
  expect(comparison.subjects[1].typed?.programs[0].routineDiffs.map(diff => diff.name)).toEqual(['Logic']);
});

it('does not treat a declared missing sidecar as a proven routine removal', async () => {
  const { comparison } = await pair(body('Output := 1;'), body('Output := 2;'), [file(sidecar, 'removed')], sidecar);
  expect(comparison.subjects[0]).toMatchObject({ state: 'unavailable', current: { evidence: { state: 'missing' } } });
  expect(comparison.subjects[0].typed).toBeUndefined();
  expect(comparison.subjects[0].routines).toEqual([]);
});

it('retains exact old/current paths for a Git rename without inferring a PLC rename', async () => {
  const renamed = routine.replace('Logic.xml', 'Renamed.xml'), before = base(), after = { ...base(), [renamed]: rll('XIC(Input)OTE(Output);', 'Different') };
  delete after[routine];
  const { comparison } = await pair(before, after, [file(renamed, 'renamed', routine)]);
  const subject = comparison.subjects[0];
  expect(subject.previous.path).toBe(routine); expect(subject.current.path).toBe(renamed);
  expect(subject.entries.filter(entry => entry.previous?.kind === 'routine' || entry.current?.kind === 'routine').map(entry => [entry.state, entry.previous?.data.name, entry.current?.data.name]))
    .toEqual([['removed', 'Logic', undefined], ['added', undefined, 'Different']]);
});

it('keeps equal routine names in different owners separate, including their original wrappers', async () => {
  const otherOwner = `${root}/Programs/Q/Q.xml`, other = `${root}/Programs/Q/Routines/Logic.xml`;
  const { comparison } = await pair({ ...base(), [otherOwner]: '<Program Name="Q"><Routines/></Program>', [other]: rll('XIC(Q);') },
    { ...base(), [routine]: rll('XIO(Input)OTE(Output);'), [otherOwner]: '<Program Name="Q"><Routines/></Program>', [other]: rll('XIO(Q);') }, [file(other), file(routine)]);
  expect(comparison.subjects.map(subject => subject.routines.map(focus => focus.current?.owner.data.name))).toEqual([['Q'], ['P']]);
  for (const subject of comparison.subjects) for (const focus of subject.routines) expect(comparison.current.parseResult.data!.resources).toContain(focus.current!.routine);
});

it('keeps every duplicate-name occurrence inspectable and uses Raw when edits cannot be paired reliably', async () => {
  const second = routine.replace('Logic.xml', 'Second.xml');
  const { comparison } = await pair({ ...base(), [second]: rll('XIC(Second);') }, { ...base(), [routine]: rll('XIO(Second);'), [second]: rll('XIO(Input);') }, [file(routine), file(second)]);
  expect(comparison.subjects.every(subject => subject.state === 'unavailable')).toBe(true);
  for (const subject of comparison.subjects) {
    expect(subject.entries.filter(entry => entry.previous?.kind === 'routine' || entry.current?.kind === 'routine').map(entry => entry.state)).toEqual(['unavailable', 'unavailable']);
    expect(subject.typed).toBeUndefined();
  }
  expect(comparison.previous.parseResult.data!.resources.filter(resource => resource.kind === 'routine').map(resource => resource.data.rungs[0].raw))
    .toEqual(['XIC(Input)OTE(Output);', 'XIC(Second);']);
});

it('excludes manifests and attributes while retaining export options as an explicit source subject', async () => {
  const { comparison } = await pair(base(), base(), [file('manifest.json'), file('.gitattributes'), file(optionsPath)]);
  expect(comparison.subjects.map(subject => subject.file.path)).toEqual([optionsPath]);
  expect(comparison.metadataFiles.map(change => change.path)).toEqual(['manifest.json', '.gitattributes']);
});

it('preserves source identity and direction for self and reverse comparisons without count summaries', async () => {
  const { comparison, previousRevision, currentRevision } = await pair(base(), { ...base(), [routine]: rll('XIO(Input)OTE(Output);') }, [file(routine)]);
  const self = compareExplodedPreviews(previousRevision, previousRevision, [file(routine)]);
  expect(self.subjects[0].state).toBe('unchanged');
  const reverse = compareExplodedPreviews(currentRevision, previousRevision, [file(routine)]).subjects[0].routines[0];
  expect(reverse.diff.oldRoutine?.rungs[0].raw).toBe('XIO(Input)OTE(Output);');
  expect(reverse.diff.newRoutine?.rungs[0].raw).toBe('XIC(Input)OTE(Output);');
  expect(reverse.current?.routine).toBe(comparison.subjects[0].routines[0].previous?.routine);
});

it('exposes meaningful task, UDT-member and AOI-interface order independently', async () => {
  const task = `${root}/Tasks/T.xml`, type = `${root}/DataTypes/T.xml`;
  const project = (reverse: boolean) => ({ ...base(), [task]: `<Task Name="T" Type="CONTINUOUS"><ScheduledPrograms>${(reverse ? ['Q', 'P'] : ['P', 'Q']).map(name => `<ScheduledProgram Name="${name}"/>`).join('')}</ScheduledPrograms></Task>`,
    [type]: `<DataType Name="T"><Members>${(reverse ? ['B', 'A'] : ['A', 'B']).map(name => `<Member Name="${name}" DataType="DINT"/>`).join('')}</Members></DataType>`,
    [aoi]: `<AddOnInstructionDefinition Name="A"><Parameters>${(reverse ? ['B', 'A'] : ['A', 'B']).map(name => `<Parameter Name="${name}" DataType="DINT" Usage="Input"/>`).join('')}</Parameters></AddOnInstructionDefinition>` });
  const { comparison } = await pair(project(false), project(true), [file(task), file(type), file(aoi)]);
  expect(comparison.subjects[0].typed?.tasks?.[0].propertyChanges).toContainEqual({ property: 'scheduledProgramNames', oldValue: ['P', 'Q'], newValue: ['Q', 'P'] });
  expect(comparison.subjects[1].typed?.dataTypes[0].propertyChanges).toContainEqual({ property: 'memberOrder', oldValue: ['A', 'B'], newValue: ['B', 'A'] });
  expect(comparison.subjects[2].typed?.aois[0].propertyChanges).toContainEqual({ property: 'parameterOrder', oldValue: ['A', 'B'], newValue: ['B', 'A'] });
});

it('does not interpret incidental restored rung numbering as a source logic edit', async () => {
  const { comparison } = await pair(base(), { ...base(), [routine]: rll('XIC(Input)OTE(Output);', 'Logic', 99) }, [file(routine)]);
  expect(comparison.subjects[0].state).toBe('source-only'); expect(comparison.subjects[0].routines).toEqual([]);
});

it('compares unique ST edit bodies separately and never flattens Original into Current', async () => {
  const original = sidecar.replace('.st', '.Original.st'), pending = sidecar.replace('.st', '.PendingEdits.st');
  const project = (current: string, pendingText: string) => ({ ...body(current), [routine]: '<Routine Name="Logic" Type="ST"><STContent/><STContent OnlineEditType="Original"/><STContent OnlineEditType="PendingEdits"/></Routine>', [original]: 'Output := 0;', [pending]: pendingText });
  const { comparison } = await pair(project('Output := 1;', ''), project('Output := 2;', ''), [file(sidecar)]);
  const diff = comparison.subjects[0].routines[0].diff;
  expect(diff.stDiff).toBeUndefined();
  expect(diff.editComparisons?.map(edit => [edit.onlineEditType, edit.state])).toEqual([[undefined, 'changed']]);
  expect(diff.editComparisons?.[0].diff?.stDiff).toEqual({ oldText: 'Output := 1;', newText: 'Output := 2;' });
  expect(new TextDecoder().decode(comparison.current.readRaw(pending))).toBe('');
  expect(new TextDecoder().decode(comparison.current.readRaw(original))).toBe('Output := 0;');
});

it('uses Raw for repeated uncertain edit labels and preserves each original body', async () => {
  const project = (text: string) => ({ ...base(), [routine]: `<Routine Name="Logic" Type="RLL"><RLLContent OnlineEditType="Original"><Rung><Text>XIC(A);</Text></Rung></RLLContent><RLLContent OnlineEditType="Original"><Rung><Text>${text}</Text></Rung></RLLContent></Routine>` });
  const { comparison } = await pair(project('XIC(B);'), project('XIO(B);'), [file(routine)]);
  expect(comparison.subjects[0].state).toBe('unavailable'); expect(comparison.subjects[0].typed).toBeUndefined();
  expect(new TextDecoder().decode(comparison.current.readRaw(routine))).toContain('<Text>XIC(A);</Text>');
  expect(new TextDecoder().decode(comparison.current.readRaw(routine))).toContain('<Text>XIO(B);</Text>');
});

it.each(['added', 'removed'] as const)('keeps a %s child-file comparison within its independently added or removed owner context', async status => {
  const empty = { [skeleton]: envelope() };
  const { comparison } = status === 'added' ? await pair(empty, base(), [file(routine, status)]) : await pair(base(), empty, [file(routine, status)]);
  const program = comparison.subjects[0].typed?.programs[0];
  expect(comparison.subjects[0].state).toBe('changed');
  expect(program).toMatchObject({ name: 'P', kind: status, contextOnly: true, routineDiffs: [{ name: 'Logic', kind: status }] });
});

it('does not attribute new detached routine bodies to an added owner descriptor subject', async () => {
  const { comparison } = await pair({ [skeleton]: envelope() }, base(), [file(owner, 'added')]);
  expect(comparison.subjects[0].typed?.programs[0]).toMatchObject({ name: 'P', kind: 'added', routineDiffs: [] });
  expect(comparison.subjects[0].typed?.programs[0].contextOnly).not.toBe(true);
  expect(comparison.subjects[0].routines).toEqual([]);
  expect(comparison.current.parseResult.data!.resources.some(resource => resource.kind === 'routine' && resource.data.name === 'Logic')).toBe(true);
});

it('keeps an unnamed declaration in a newly added owner unavailable instead of claiming a typed addition', async () => {
  const path = `${root}/Programs/P/Tags/Unknown.xml`;
  const { comparison } = await pair({ [skeleton]: envelope() }, { ...base(), [owner]: '<Program Name="P"><Tags/><Routines/></Program>', [path]: '<Tag DataType="DINT"/>' }, [file(path, 'added')]);
  const subject = comparison.subjects[0];
  expect(subject.state).toBe('unavailable');
  expect(subject.entries).toContainEqual(expect.objectContaining({ state: 'unavailable', current: expect.objectContaining({ kind: 'tag' }) }));
  expect(subject.typed).toBeUndefined();
  expect(new TextDecoder().decode(comparison.current.readRaw(path))).toBe('<Tag DataType="DINT"/>');
});
