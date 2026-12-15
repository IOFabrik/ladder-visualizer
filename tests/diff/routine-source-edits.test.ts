import { expectNoTypedChanges } from './expect-records';
import { describe, expect, it } from 'vitest';
import { parseDocumentString } from '../../src/parsers';
import { compareRoutineSources } from '../../src/diff/compareRoutineSources';
import { diffRoutines } from '../../src/diff/diffControllers';
import { diffDocuments } from '../../src/diff/diffDocuments';
import type { PlcResource } from '../../src/types';

type RoutineResource = Extract<PlcResource, { kind: 'routine' }>;
const owner = { kind: 'program' as const, name: 'P' };
const labelAttribute = (label: string | undefined) => label === undefined ? '' : ` OnlineEditType="${label}"`;
const rll = (label: string | undefined, texts: string[]) => `<RLLContent${labelAttribute(label)}>${texts.map((text, i) => `<Rung Number="${i}" Type="N"><Text><![CDATA[${text}]]></Text></Rung>`).join('')}</RLLContent>`;
const st = (label: string | undefined, texts: string[]) => `<STContent${labelAttribute(label)}>${texts.map((text, i) => `<Line Number="${i}"><![CDATA[${text}]]></Line>`).join('')}</STContent>`;
const fbd = (pins = 'Command Running') => `<FBDContent SheetSize="A4" SheetOrientation="Landscape"><Sheet Number="1"><AddOnInstruction Name="Valve" ID="1" X="80" Y="40" Operand="Valve01" VisiblePins="${pins}"/></Sheet></FBDContent>`;
const definitions = (usage: string) => `<AddOnInstructionDefinitions><AddOnInstructionDefinition Name="Valve"><Parameters><Parameter Name="Command" DataType="BOOL" Usage="${usage}" Visible="true"/><Parameter Name="Running" DataType="BOOL" Usage="Output" Visible="true"/></Parameters></AddOnInstructionDefinition></AddOnInstructionDefinitions>`;

/** Controlled inline XML establishes behavior, not vendor-export provenance. */
function parsed(type: string, body: string, description?: string, definition = '') {
  const source = `<RSLogix5000Content SchemaRevision="1.0" SoftwareRevision="35.01" TargetType="Controller" TargetName="C"><Controller Name="C" ProcessorType="1756-L85E">${definition}<Programs><Program Name="P"><Routines><Routine Name="Logic" Type="${type}">${description === undefined ? '' : `<Description>${description}</Description>`}${body}</Routine></Routines></Program></Programs></Controller></RSLogix5000Content>`;
  const result = parseDocumentString(source, 'l5x');
  expect(result.success).toBe(true);
  const document = result.data!;
  const resource = document.resources.find((item): item is RoutineResource => item.kind === 'routine' && item.data.name === 'Logic');
  if (!resource) throw new Error('Controlled routine missing');
  return { document, resource, source };
}
type Parsed = ReturnType<typeof parsed>;
const compare = (previous: Parsed | undefined, current: Parsed | undefined) => compareRoutineSources(
  previous?.document, current?.document, previous?.resource, current?.resource, owner,
);

describe('routine comparison from physical edit bodies', () => {
  it.each(['RLL', 'ST'])('keeps ordinary unlabeled %s comparison on the existing engine', type => {
    const body = type === 'RLL' ? rll : st;
    const previous = parsed(type, body(undefined, [type === 'RLL' ? 'XIC(A)OTE(B);' : 'B := A;']));
    const current = parsed(type, body(undefined, [type === 'RLL' ? 'XIO(A)OTE(B);' : 'B := NOT A;']));
    const result = compare(previous, current);
    expect(result.available).toBe(true);
    expect(result.diff).toEqual(diffRoutines([previous.resource.data], [current.resource.data], [], owner)[0]);
    expect(result.diff?.editComparisons).toBeUndefined();
    expect(result.diff?.oldRoutine).toBe(previous.resource.data);
    expect(result.diff?.newRoutine).toBe(current.resource.data);
    expect(compare(previous, previous)).toMatchObject({ available: true, diff: undefined });
  });

  it.each(['RLL', 'ST'])('compares each %s edit label even when their changes cancel in the aggregate', type => {
    const body = type === 'RLL' ? rll : st, a = type === 'RLL' ? 'XIC(A)OTE(B);' : 'B := A;', b = type === 'RLL' ? 'XIO(A)OTE(B);' : 'B := NOT A;';
    const previous = parsed(type, body('Current', [a]) + body('PendingEdits', [b]));
    const current = parsed(type, body('PendingEdits', [a]) + body('Current', [b]));
    expect(diffRoutines([previous.resource.data], [current.resource.data], [], owner)).toEqual([]);
    const result = compare(previous, current);
    expect(result.available).toBe(true);
    expect(result.diff).toMatchObject({ kind: 'modified', name: 'Logic' });
    expect(result.diff?.rungDiffs).toBeUndefined();
    expect(result.diff?.rungAlignment).toBeUndefined();
    expect(result.diff?.stDiff).toBeUndefined();

    expect(result.diff?.editComparisons).toHaveLength(2);
    for (const edit of result.diff!.editComparisons!) {
      expect(edit.state).toBe('changed');
      expect(edit.diff?.kind).toBe('modified');
      const oldBody = type === 'RLL' ? edit.previous!.rungs : edit.previous!.stContent;
      const newBody = type === 'RLL' ? edit.current!.rungs : edit.current!.stContent;
      expect(oldBody).toHaveLength(1);
      expect(newBody).toHaveLength(1);
      expect(oldBody?.[0]).not.toEqual(newBody?.[0]);
    }
    expect(result.diff?.oldRoutine).toBe(previous.resource.data);
    expect(result.diff?.newRoutine).toBe(current.resource.data);
    const reverse = compare(current, previous);
    expect(reverse.diff?.editComparisons?.map(edit => edit.state)).toEqual(['changed', 'changed']);
    expect(compare(previous, previous)).toMatchObject({ available: true, diff: undefined });
  });

  it.each(['RLL', 'ST'])('keeps unlabeled, explicit-empty, Current, Original and PendingEdits %s bodies distinct', type => {
    const body = type === 'RLL' ? rll : st, text = type === 'RLL' ? 'NOP();' : 'A := 1;';
    const previous = parsed(type, body(undefined, [text]) + body('', [text]) + body('Current', [text]) + body('Original', [text]) + body('PendingEdits', [text]));
    const current = parsed(type, body('PendingEdits', [text]) + body('Original', [text]) + body('Current', [text]) + body('', [text]) + body(undefined, [text]), 'New description');
    const result = compare(previous, current);
    expect(result.available).toBe(true);
    expect(result.diff?.propertyChanges).toContainEqual({ property: 'description', oldValue: undefined, newValue: 'New description' });
    const edits = result.diff?.editComparisons!;
    expect(edits).toHaveLength(5);
    expect(new Set(edits.map(edit => JSON.stringify([edit.onlineEditType]))).size).toBe(5);
    expect(edits.every(edit => edit.state === 'unchanged' && edit.previous && edit.current && !edit.diff)).toBe(true);
    expect(result.diff?.rungDiffs).toBeUndefined();
    expect(result.diff?.stDiff).toBeUndefined();
  });

  it.each(['RLL', 'ST'])('retains unchanged %s variants beside added and removed known empty bodies', type => {
    const body = type === 'RLL' ? rll : st, text = type === 'RLL' ? 'NOP();' : 'A := 1;';
    const previous = parsed(type, body('Current', [text]) + body('Original', []));
    const current = parsed(type, body('Current', [text]) + body('PendingEdits', []));
    const result = compare(previous, current);
    expect(result.available).toBe(true);
    expect(result.diff?.editComparisons).toEqual(expect.arrayContaining([
      expect.objectContaining({ onlineEditType: 'Current', state: 'unchanged', previous: expect.any(Object), current: expect.any(Object) }),
      expect.objectContaining({ onlineEditType: 'Original', state: 'changed', diff: expect.objectContaining({ kind: 'removed' }) }),
      expect.objectContaining({ onlineEditType: 'PendingEdits', state: 'changed', diff: expect.objectContaining({ kind: 'added' }) }),
    ]));
    expect(result.diff?.rungDiffs).toBeUndefined();
    expect(result.diff?.stDiff).toBeUndefined();
  });

  it.each(['RLL', 'ST'])('never substitutes an explicit Current %s body for an unlabeled body', type => {
    const body = type === 'RLL' ? rll : st;
    const result = compare(parsed(type, body(undefined, [])), parsed(type, body('Current', [])));
    expect(result.available).toBe(true);
    expect(result.diff?.editComparisons).toHaveLength(2);
    expect(result.diff?.editComparisons).toEqual(expect.arrayContaining([
      expect.objectContaining({ state: 'changed', diff: expect.objectContaining({ kind: 'removed' }) }),
      expect.objectContaining({ onlineEditType: 'Current', state: 'changed', diff: expect.objectContaining({ kind: 'added' }) }),
    ]));
  });

  it.each(['RLL', 'ST'])('preserves declared-empty %s bodies and knows whole-routine absence', type => {
    const body = type === 'RLL' ? rll : st, current = parsed(type, body(undefined, []));
    expect(compare(current, current)).toMatchObject({ available: true, diff: undefined });
    expect(compare(undefined, current)).toMatchObject({ available: true, diff: { kind: 'added', newRoutine: current.resource.data } });
    expect(compare(current, undefined)).toMatchObject({ available: true, diff: { kind: 'removed', oldRoutine: current.resource.data } });
    expect(compare(undefined, undefined)).toEqual({ available: true });
  });

  it.each(['RLL', 'ST'].flatMap(type => [undefined, 'Current'].map(label => ({ type, label }))))('marks duplicate $type edit labels unavailable and keeps only proven header changes: $label', ({ type, label }) => {
    const body = type === 'RLL' ? rll : st, text = type === 'RLL' ? 'NOP();' : 'A := 1;';
    const previous = parsed(type, body(label, [text]) + body(label, [text]));
    const current = parsed(type, body(label, [text]) + body(label, [text]), 'New description');
    const result = compare(previous, current);
    expect(result.available).toBe(false);
    expect(result.reason).toEqual(expect.any(String));
    expect(result.diff).toMatchObject({ kind: 'modified', bodyComparison: 'unavailable', oldRoutine: previous.resource.data, newRoutine: current.resource.data });
    expect(result.diff?.rungDiffs).toBeUndefined();
    expect(result.diff?.stDiff).toBeUndefined();
    expect(result.diff?.editComparisons).toBeUndefined();
    expect(result.editComparisons).toHaveLength(4);
    expect(result.editComparisons?.every(edit => edit.state === 'unavailable' && !(edit.previous && edit.current))).toBe(true);
    expect(compare(previous, previous)).toMatchObject({ available: false, diff: undefined });
  });

  it.each(['RLL', 'ST'])('exposes all unchanged %s body pairs and their exact source paths without inventing a typed change', type => {
    const body = type === 'RLL' ? rll : st;
    const previous = parsed(type, body('Current', ['NOP();']) + body('PendingEdits', ['NOP();']));
    const current = parsed(type, body('PendingEdits', ['NOP();']) + body('Current', ['NOP();']));
    const result = compare(previous, current), bodyName = type === 'RLL' ? 'RLLContent' : 'STContent';
    expect(result.available).toBe(true);
    expect(result.diff).toBeUndefined();
    expect(result.editComparisons).toEqual([
      expect.objectContaining({ onlineEditType: 'Current', state: 'unchanged', previousSourcePath: `${previous.resource.sourcePath}/${bodyName}[1]`, currentSourcePath: `${current.resource.sourcePath}/${bodyName}[2]` }),
      expect.objectContaining({ onlineEditType: 'PendingEdits', state: 'unchanged', previousSourcePath: `${previous.resource.sourcePath}/${bodyName}[2]`, currentSourcePath: `${current.resource.sourcePath}/${bodyName}[1]` }),
    ]);
    expect(result.editComparisons?.every(edit => edit.previous && edit.current && !edit.diff)).toBe(true);
  });

  it.each(['RLL', 'ST', 'FBD', 'SFC'])('does not manufacture an empty %s body from missing source', type => {
    const previous = parsed(type, ''), current = parsed(type, '', 'New description');
    const result = compare(previous, current);
    expect(result.available).toBe(false);
    expect(result.reason).toEqual(expect.any(String));
    expect(result.diff).toMatchObject({ bodyComparison: 'unavailable', propertyChanges: [{ property: 'description', newValue: 'New description' }] });
    expect(result.diff?.rungDiffs).toBeUndefined();
    expect(result.diff?.stDiff).toBeUndefined();
    expect(result.diff?.fbdDiff).toBeUndefined();
    expect(compare(previous, previous).diff).toBeUndefined();
  });

  it.each(['RLL', 'ST'])('reads %s ownership evidence a bounded number of times across edit bodies', type => {
    const body = type === 'RLL' ? rll : st;
    const rows = Array.from({ length: 64 }, (_, i) => type === 'RLL' ? 'NOP();' : 'Count := ' + i + ';');
    const current = parsed(type, body('Original', rows) + body('PendingEdits', rows));
    const evidence = type === 'RLL' ? current.document.resources.filter(item => item.kind === 'rung')
      : current.document.mappings.filter(item => /^stContent\.\d+\.text$/.test(item.field));
    expect(evidence).toHaveLength(2 * rows.length);
    let reads = 0;
    for (const item of evidence) {
      const path = item.sourcePath;
      Object.defineProperty(item, 'sourcePath', { get() { reads++; return path; } });
    }
    const result = compare(undefined, current);
    expect(result.available).toBe(true);
    expect(result.editComparisons?.map(edit => edit.state)).toEqual(['changed', 'changed']);
    expect(reads).toBeLessThanOrEqual(4 * evidence.length);
  });

  it.each(['missing source headers', 'missing rung resource', 'duplicate rung resource', 'missing ST mapping', 'duplicate ST mapping', 'duplicate ST leaf'])('rejects incomplete partition evidence: %s', mode => {
    const type = mode.includes('ST') ? 'ST' : 'RLL', body = type === 'ST' ? st : rll;
    const previous = parsed(type, body('Current', [type === 'ST' ? 'A := 1;' : 'NOP();']));
    const current = parsed(type, body('Current', [type === 'ST' ? 'A := 2;' : 'XIC(A)OTE(B);']));
    if (mode === 'missing source headers') delete current.document.sourceElements;
    if (mode === 'missing rung resource') current.document.resources = current.document.resources.filter(item => item.kind !== 'rung');
    if (mode === 'duplicate rung resource') current.document.resources.push({ ...current.document.resources.find(item => item.kind === 'rung')! });
    if (mode === 'duplicate ST leaf') {
      const mapping = current.document.mappings.find(item => item.field === 'stContent.0.text')!;
      current.document.mappings.push({ ...mapping, sourcePath: mapping.sourcePath.replace('/#cdata', '/#text') });
    }
    if (mode === 'missing ST mapping') current.document.mappings = current.document.mappings.filter(item => item.field !== 'stContent.0.text');
    if (mode === 'duplicate ST mapping') current.document.mappings.push({ ...current.document.mappings.find(item => item.field === 'stContent.0.text')! });
    const result = compare(previous, current);
    expect(result.available).toBe(false);
    expect(result.reason).toEqual(expect.any(String));
    expect(result.diff).toBeUndefined();
  });

  it('requires a document for a present routine and never changes input models or source inventory', () => {
    const previous = parsed('RLL', rll('Current', ['NOP();'])), current = parsed('RLL', rll('Current', ['XIC(A)OTE(B);']));
    const before = JSON.stringify([previous, current]);
    const result = compare(previous, current);
    expect(result.diff?.editComparisons?.[0].previous?.rungs[0]).toBe(previous.resource.data.rungs[0]);
    expect(result.diff?.editComparisons?.[0].current?.rungs[0]).toBe(current.resource.data.rungs[0]);
    expect(JSON.stringify([previous, current])).toBe(before);
    expect(compareRoutineSources(undefined, current.document, previous.resource, current.resource, owner)).toMatchObject({ available: false, diff: undefined });
  });

  it('uses direct FBD source while retaining each side’s full AOI definitions and ports', () => {
    const previous = parsed('FBD', fbd(), undefined, definitions('Input'));
    const contextOnly = parsed('FBD', fbd(), undefined, definitions('Output'));
    expect(compare(previous, contextOnly)).toMatchObject({ available: true, diff: undefined });
    const current = parsed('FBD', fbd('Running'), undefined, definitions('Output'));
    const result = compare(previous, current);
    expect(result.available).toBe(true);
    expect(result.diff?.fbdDiff?.hasChanges).toBe(true);
    const element = result.diff!.fbdDiff!.sheets[0].elements[0];
    expect(element.propertyChanges.some(change => change.property.startsWith('visiblePins'))).toBe(true);
    expect(element.propertyChanges.some(change => change.property.startsWith('ports'))).toBe(false);
    expect(element.oldValue).toBe(previous.resource.data.fbd!.sheets[0].elements[0]);
    expect(element.newValue).toBe(current.resource.data.fbd!.sheets[0].elements[0]);
    expect(compare(current, previous).diff?.fbdDiff?.hasChanges).toBe(true);
  });

  it.each(['multiple bodies', 'explicit edit label', 'missing fragment'])('does not compare unsupported legacy/custom FBD evidence: %s', mode => {
    const previous = parsed('FBD', fbd(), undefined, definitions('Input'));
    const current = parsed('FBD', fbd(), undefined, definitions('Output'));
    const header = current.document.sourceElements!.find(item => item.parentPath === current.resource.sourcePath && item.name === 'FBDContent')!;
    if (mode === 'multiple bodies') current.document.sourceElements!.push({ ...header, sourcePath: header.sourcePath.replace('FBDContent[1]', 'FBDContent[2]') });
    if (mode === 'explicit edit label') header.attributes.OnlineEditType = 'Current';
    if (mode === 'missing fragment') current.document.fragments = current.document.fragments.filter(item => !item.path.endsWith('/FBDContent[1]'));
    const result = compare(previous, current);
    expect(result.available).toBe(false);
    expect(result.diff).toBeUndefined();
  });

  it('keeps RLL/ST type changes on the existing engine for uniquely mapped unlabeled bodies', () => {
    const previous = parsed('RLL', rll(undefined, ['NOP();'])), current = parsed('ST', st(undefined, ['A := 1;']));
    const result = compare(previous, current);
    expect(result.available).toBe(true);
    expect(result.diff?.propertyChanges).toContainEqual({ property: 'type', oldValue: 'RLL', newValue: 'ST' });
    expect(result.diff?.rungDiffs?.[0].kind).toBe('removed');
    expect(result.diff?.stDiff?.newText).toBe('A := 1;');
  });
});

describe('physical routine bodies through full document comparison', () => {
  const compareSources = (previous: string, current: string) => diffDocuments(
    { state: 'present', source: previous }, { state: 'present', source: current },
  );
  const inAOI = (source: string) => source
    .replace('<Programs><Program Name="P">', '<AddOnInstructionDefinitions><AddOnInstructionDefinition Name="P">')
    .replace('</Program></Programs>', '</AddOnInstructionDefinition></AddOnInstructionDefinitions>');

  it.each(['RLL', 'ST'].flatMap(type => ['program', 'aoi'].map(kind => ({ type, kind }))))('finds $kind $type edit-body changes when the core aggregate stays identical', ({ type, kind }) => {
    const body = type === 'RLL' ? rll : st, a = type === 'RLL' ? 'XIC(A)OTE(B);' : 'B := A;', b = type === 'RLL' ? 'XIO(A)OTE(B);' : 'B := NOT A;';
    const previous = parsed(type, body('Current', [a]) + body('PendingEdits', [b]));
    const current = parsed(type, body('PendingEdits', [a]) + body('Current', [b]));
    const result = compareSources(kind === 'aoi' ? inAOI(previous.source) : previous.source, kind === 'aoi' ? inAOI(current.source) : current.source);
    const owners = kind === 'program' ? result.typed?.programs : result.typed?.aois;
    expect(owners).toHaveLength(1);
    expect(owners?.[0]).toMatchObject({ name: 'P', kind: 'modified' });
    const routine = owners?.[0].routineDiffs?.[0];
    expect(routine).toMatchObject({ name: 'Logic', kind: 'modified' });
    expect(routine?.editComparisons).toHaveLength(2);
    expect(routine?.editComparisons?.every(edit => edit.state === 'changed' && edit.previousSourcePath && edit.currentSourcePath)).toBe(true);
    expect(routine?.rungDiffs).toBeUndefined();
    expect(routine?.rungAlignment).toBeUndefined();
    expect(routine?.stDiff).toBeUndefined();
    const oldDocument = result.oldRevision.state === 'present' ? result.oldRevision.parseResult.data! : undefined;
    const newDocument = result.newRevision.state === 'present' ? result.newRevision.parseResult.data! : undefined;
    expect(routine?.oldRoutine).toBe(oldDocument?.resources.find(item => item.kind === 'routine')?.data);
    expect(routine?.newRoutine).toBe(newDocument?.resources.find(item => item.kind === 'routine')?.data);
    const self = compareSources(previous.source, previous.source);
    expectNoTypedChanges(self.typed);
  });

  it.each(['unchanged', 'formatting', 'unknown field'])('keeps AOI definition changes out of a %s caller’s direct FBD diff', mode => {
    const previous = parsed('FBD', fbd(), undefined, definitions('Input'));
    let current = parsed('FBD', fbd(), undefined, definitions('Output')).source;
    if (mode === 'formatting') current = current.replace(' X="80"', '\n  X="80"');
    if (mode === 'unknown field') current = current.replace(' Operand="Valve01"', ' Operand="Valve01" Future="unknown"');
    const result = compareSources(previous.source, current);
    expect(result.typed?.programs).toEqual([]);
    expect(result.typed?.aois).toMatchObject([{ name: 'Valve', kind: 'modified', parameterDiffs: [{ name: 'Command', kind: 'modified', propertyChanges: [{ property: 'usage', oldValue: 'Input', newValue: 'Output' }] }] }]);

    expect(result.source.status).toBe('different');
  });

  it('keeps direct FBD edits and original side-specific rendering models in full L5X comparison', () => {
    const previous = parsed('FBD', fbd(), undefined, definitions('Input'));
    const current = parsed('FBD', fbd('Running'), undefined, definitions('Output'));
    const result = compareSources(previous.source, current.source), routine = result.typed?.programs[0].routineDiffs[0];
    expect(routine?.fbdDiff?.hasChanges).toBe(true);
    const element = routine!.fbdDiff!.sheets[0].elements[0];
    expect(element.propertyChanges.some(change => change.property.startsWith('visiblePins'))).toBe(true);
    expect(element.propertyChanges.some(change => change.property.startsWith('ports'))).toBe(false);
    expect(routine?.fbdDiff?.oldBody).toBe(routine?.oldRoutine?.fbd);
    expect(routine?.fbdDiff?.newBody).toBe(routine?.newRoutine?.fbd);
  });

  it('reports source-specific unavailable edit bodies without manufacturing typed changes', () => {
    const previous = parsed('RLL', rll('Current', ['NOP();']) + rll('Current', ['NOP();']));
    const unchanged = compareSources(previous.source, previous.source);
    expectNoTypedChanges(unchanged.typed);
    expect(unchanged.coverage.limits).toEqual(expect.arrayContaining([
      expect.objectContaining({ code: 'UNAVAILABLE_ROUTINE_CONTENT', revision: 'previous', sourcePath: previous.resource.sourcePath }),
      expect.objectContaining({ code: 'UNAVAILABLE_ROUTINE_CONTENT', revision: 'current', sourcePath: previous.resource.sourcePath }),
    ]));
    const current = parsed('RLL', rll('Current', ['NOP();']) + rll('Current', ['NOP();']), 'Changed header');
    const result = compareSources(previous.source, current.source);
    expect(result.typed?.programs[0].routineDiffs).toMatchObject([{ name: 'Logic', bodyComparison: 'unavailable', propertyChanges: [{ property: 'description' }] }]);
    expect(result.typed?.programs[0].routineDiffs[0].rungDiffs).toBeUndefined();
  });

  it('exposes unresolved normalized correspondence as a document comparison limit', () => {
    const previous = parsed('RLL', rll(undefined, ['NOP();']));
    const duplicate = previous.source.replace('</Routines>', '<Routine Name="Logic" Type="RLL"><RLLContent><Rung Number="0" Type="N"><Text>NOP();</Text></Rung></RLLContent></Routine></Routines>');
    const result = compareSources(duplicate, duplicate);
    expect(result.typed?.correspondence?.length).toBeGreaterThan(0);
    expect(result.coverage.limits).toContainEqual(expect.objectContaining({ code: 'AMBIGUOUS_CORRESPONDENCE' }));
    expectNoTypedChanges(result.typed);
  });

  it.each([false, true])('retains opaque Task source without inventing a decoded addition or removal: reverse=%s', reverse => {
    const base = parsed('RLL', rll(undefined, [])).source;
    const opaque = '<EncodedData EncodedType="Task" Name="T"><![CDATA[unsupported-task-payload]]></EncodedData>';
    const task = '<Task Name="T" Type="PERIODIC" Rate="10" Priority="1"><ScheduledPrograms/></Task>';
    const source = (content: string) => base.replace('</Controller>', `<Tasks>${content}</Tasks></Controller>`);
    const previous = source(reverse ? task : opaque), current = source(reverse ? opaque : task);
    const result = compareSources(previous, current);
    expect(result.oldRevision).toMatchObject({ state: 'present', source: previous, parseResult: { success: true } });
    expect(result.newRevision).toMatchObject({ state: 'present', source: current, parseResult: { success: true } });
    expect(result.typed?.tasks).toEqual([]);

    expect(result.coverage.limits).toContainEqual(expect.objectContaining({
      code: 'UNAVAILABLE_RESOURCE_CONTENT', revision: reverse ? 'current' : 'previous',
      sourcePath: '/RSLogix5000Content/Controller[1]/Tasks[1]/EncodedData[1]',
    }));
    expect(result.source.status).toBe('different');
    // A wrapper on the same side does not disprove a genuinely new decoded task.
    const knownChange = reverse ? compareSources(source(opaque + task), base) : compareSources(base, source(opaque + task));
    expect(knownChange.typed?.tasks).toMatchObject([{ name: 'T', kind: reverse ? 'removed' : 'added' }]);
  });

  it.each([
    { mode: 'local foreign namespace', inherited: '', local: ' xmlns="urn:vendor"', foreign: true },
    { mode: 'inherited foreign namespace', inherited: ' xmlns="urn:vendor"', local: '', foreign: true },
    { mode: 'explicit empty default reset', inherited: ' xmlns="urn:vendor"', local: ' xmlns=""', foreign: false },
    { mode: 'empty parent default reset', inherited: ' xmlns=""', local: '', foreign: false },
  ].flatMap(test => [false, true].map(reverse => ({ ...test, reverse }))))('uses nearest namespace declaration for opaque identity: $mode, reverse=$reverse', ({ mode, inherited, local, foreign, reverse }) => {
    const decoded = parsed('RLL', rll(undefined, ['NOP();'])).source;
    let opaque = decoded.replace(/<Routine Name="Logic"[\s\S]*?<\/Routine>/,
      `<EncodedData${local} Name="Logic" EncodedType="Routine"><![CDATA[foreign-or-native-payload]]></EncodedData>`)
      .replace('<Routines>', `<Routines${inherited}>`);
    if (mode === 'empty parent default reset') opaque = opaque.replace('<Program Name="P">', '<Program xmlns="urn:vendor" Name="P">');
    const result = compareSources(reverse ? decoded : opaque, reverse ? opaque : decoded);
    expect(result.oldRevision).toMatchObject({ parseResult: { success: true } });
    expect(result.newRevision).toMatchObject({ parseResult: { success: true } });
    expect(result.coverage.limits).toContainEqual(expect.objectContaining({ code: 'UNAVAILABLE_RESOURCE_CONTENT', revision: reverse ? 'current' : 'previous' }));
    if (mode === 'empty parent default reset') {
      const change = result.typed?.programs[0], nativeRevision = reverse ? result.oldRevision : result.newRevision;
      expect(change).toMatchObject({ name: 'P', kind: reverse ? 'removed' : 'added', routineDiffs: [{ name: 'Logic', kind: reverse ? 'removed' : 'added' }] });
      const nativeOwner = nativeRevision.state === 'present' ? nativeRevision.parseResult.data!.resources.find(resource => resource.kind === 'program') : undefined;
      expect(reverse ? change?.oldProgram : change?.newProgram).toBe(nativeOwner?.data);
      const foreignRevision = reverse ? result.newRevision : result.oldRevision;
      expect(foreignRevision.state === 'present' && foreignRevision.parseResult.data!.resources.some(resource => resource.kind === 'program' && resource.data.name === 'P')).toBe(true);
    } else if (foreign) expect(result.typed?.programs[0]?.routineDiffs).toMatchObject([{ name: 'Logic', kind: reverse ? 'removed' : 'added' }]);
    else expectNoTypedChanges(result.typed);
    const revision = reverse ? result.newRevision : result.oldRevision;
    expect(revision).toMatchObject({ source: opaque, parseResult: { data: { encodedData: [expect.objectContaining({ payload: 'foreign-or-native-payload' })] } } });
  });
});
