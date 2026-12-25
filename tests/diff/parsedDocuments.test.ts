import { expectNoTypedChanges } from './expect-records';
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import * as publicApi from '../../src';
import * as parsers from '../../src/parsers';
import { diffParsedDocuments, type ParsedDocumentRevision } from '../../src/diff/diffParsedDocuments';
import * as routines from '../../src/diff/diffRoutines';
import { findSourceElement } from '../../src/source-elements';

const read = (name: string) => readFileSync(new URL(`../fixtures/l5x/${name}.L5X`, import.meta.url), 'utf8');
const day = (side: string) => readFileSync(new URL(`../fixtures/exploded-preview/day-of-week/${side}.L5X`, import.meta.url), 'utf8');
const present = (source: string) => ({ state: 'present' as const, source });
function parsed(source: string): ParsedDocumentRevision {
  const parseResult = parsers.parseDocumentString(source, 'l5x');
  expect(parseResult.success).toBe(true);
  return { state: 'present', parseResult };
}
function parity(previous: string, current: string) {
  const result = diffParsedDocuments(parsed(previous), parsed(current));
  const wrapped = publicApi.diffDocuments(present(previous), present(current));
  expect(result.typed).toEqual(wrapped.typed);
  expect(result.coverage).toEqual({ ...wrapped.coverage,
    limits: wrapped.coverage.limits.filter(limit => limit.code !== 'SOURCE_TEXT_ONLY') });
  return result;
}
const envelope = (owners: string) => `<RSLogix5000Content TargetName="C" TargetType="Controller"><Controller Name="C">${owners}</Controller></RSLogix5000Content>`;
const body = (type: string) => type === 'RLL'
  ? '<RLLContent><Rung Number="0" Type="N"><Text>NOP();</Text></Rung></RLLContent>'
  : '<STContent><Line Number="0">Value := 1;</Line></STContent>';
const routine = (type: string, content: string) => `<Routine Name="Logic" Type="${type}">${content}</Routine>`;
const owner = (kind: string, content: string, name = 'P') => kind === 'program'
  ? `<Programs><Program Name="${name}"><Routines>${content}</Routines></Program></Programs>`
  : `<AddOnInstructionDefinitions><AddOnInstructionDefinition Name="${name}"><Routines>${content}</Routines></AddOnInstructionDefinition></AddOnInstructionDefinitions>`;
function freeze(value: unknown, seen = new WeakSet<object>()) {
  if (value === null || typeof value !== 'object' || seen.has(value)) return;
  seen.add(value);
  for (const child of Object.values(value)) freeze(child, seen);
  Object.freeze(value);
}

/** Count element reads of the document collections, independent of machine speed. */
function countedReads(revision: ParsedDocumentRevision) {
  if (revision.state !== 'present') throw new Error('Missing parsed revision');
  let reads = 0;
  const counted = <T extends object>(items: T[]) => new Proxy(items, { get(target, key, receiver) {
    if (typeof key === 'string' && /^\d+$/.test(key)) reads++;
    return Reflect.get(target, key, receiver);
  } });
  const document = revision.parseResult.data!;
  const view = { ...document, resources: counted(document.resources), mappings: counted(document.mappings),
    fragments: counted(document.fragments), sourceElements: counted(document.sourceElements!) };
  return { revision: { ...revision, parseResult: { ...revision.parseResult, data: view } } as ParsedDocumentRevision, reads: () => reads };
}

describe('internal coverage-aware parsed-document comparison', () => {
  it('reads a document in proportion to its size, not once per routine or row', () => {
    const work = (routines: number) => {
      const source = envelope(owner('program', Array.from({ length: routines }, (_, i) => {
        const rows = Array.from({ length: 5 }, (_, row) => row);
        return `<Routine Name="L${i}" Type="RLL"><RLLContent>${rows.map(row => `<Rung Number="${row}" Type="N"><Text>XIC(A${row})OTE(B${i});</Text></Rung>`).join('')}</RLLContent></Routine>`
          + `<Routine Name="T${i}" Type="ST"><STContent>${rows.map(row => `<Line Number="${row}">A${row} := ${i};</Line>`).join('')}</STContent></Routine>`;
      }).join('')));
      const previous = countedReads(parsed(source)), current = countedReads(parsed(source));
      expectNoTypedChanges(diffParsedDocuments(previous.revision, current.revision).typed);
      return previous.reads() + current.reads();
    };
    expect(work(40) / work(10)).toBeLessThan(5);
  });

  it('compares each routine body once', () => {
    const source = (value: string) => envelope(owner('program', routine('RLL', body('RLL').replace('NOP();', `XIC(${value})OTE(B);`))
      + routine('ST', body('ST').replace('Value', value)).replace('Logic', 'Text')) + owner('aoi', routine('RLL', body('RLL'))));
    const compare = vi.spyOn(routines, 'compareRoutineBodies');
    try {
      expect(diffParsedDocuments(parsed(source('A')), parsed(source('B'))).typed?.programs[0].routineDiffs).toHaveLength(2);
      expect(compare).toHaveBeenCalledTimes(3);
    } finally { compare.mockRestore(); }
  });

  it('locates the source of many declarations without reading the document for each of them', () => {
    const members = Array.from({ length: 200 }, (_, index) => `<Member Name="M${index}" DataType="DINT"/>`).join('');
    const counted = countedReads(parsed(envelope(`<DataTypes><DataType Name="T"><Members>${members}</Members></DataType></DataTypes>`)));
    if (counted.revision.state !== 'present') throw new Error('Missing parsed revision');
    const document = counted.revision.parseResult.data!;
    const type = document.resources.find(resource => resource.kind === 'dataType')!.data;
    expect(findSourceElement(document, type.members[0])?.attributes.Name).toBe('M0');
    const afterFirst = counted.reads();
    for (const member of type.members) expect(findSourceElement(document, member)?.attributes.Name).toBe(member.name);
    expect(counted.reads()).toBeLessThan(2 * afterFirst);
  });

  it('matches the one DayOfWeek rung, owning routine/program and coverage without parsing or mutating inputs', () => {
    const oldRevision = parsed(day('previous')), newRevision = parsed(day('current'));
    const snapshot = JSON.stringify([oldRevision, newRevision]);
    freeze(oldRevision); freeze(newRevision);
    const parse = vi.spyOn(parsers, 'parseDocumentString');
    try {
      const result = diffParsedDocuments(oldRevision, newRevision);
      expect(parse).not.toHaveBeenCalled();
      expect(JSON.stringify([oldRevision, newRevision])).toBe(snapshot);
      expect(result.typed?.programs).toMatchObject([{ name: 'MainProgram', kind: 'modified', routineDiffs: [
        { name: 'Test_DOW', kind: 'modified', rungDiffs: [{ kind: 'modified', oldRung: { number: 1 }, newRung: { number: 1 } }] },
      ] }]);

      expect(result.typed?.controllerInfo.changes).toEqual([]);
      for (const key of ['tasks', 'tags', 'dataTypes', 'aois', 'modules'] as const) expect(result.typed?.[key]).toEqual([]);
      if (oldRevision.state !== 'present' || newRevision.state !== 'present') throw new Error('Missing parsed revisions');
      const oldRoutine = oldRevision.parseResult.data!.resources.find(resource => resource.kind === 'routine')!;
      expect(result.typed?.programs[0].routineDiffs[0].oldRoutine).toBe(oldRoutine.data);
      expect(result).not.toHaveProperty('source');
    } finally { parse.mockRestore(); }
    const equivalent = parity(day('previous'), day('current'));
    expect(equivalent.coverage).toMatchObject({ typed: 'available', complete: false });
  });

  it.each(['program', 'aoi'])('suppresses unavailable bodies but retains independent %s header edits', kind => {
    for (const type of ['RLL', 'ST']) for (const unavailable of ['', '<ExternalContent><ExternalRoutineXml>opaque</ExternalRoutineXml></ExternalContent>']) {
      const decoded = envelope(owner(kind, routine(type, body(type))));
      const changed = envelope(owner(kind, routine(type, `<Description>Changed header</Description>${unavailable}`)));
      for (const [previous, current] of [[decoded, changed], [changed, decoded]]) {
        const result = parity(previous, current);
        const diffs = kind === 'program' ? result.typed?.programs : result.typed?.aois;
        expect(diffs).toHaveLength(1);
        expect(diffs?.[0].routineDiffs).toMatchObject([{ name: 'Logic', kind: 'modified', bodyComparison: 'unavailable',
          propertyChanges: [expect.objectContaining({ property: 'description' })] }]);
        expect(diffs?.[0].routineDiffs?.[0].rungDiffs).toBeUndefined();
        expect(diffs?.[0].routineDiffs?.[0].stDiff).toBeUndefined();

        expect(result.coverage.limits).toContainEqual(expect.objectContaining({ code: 'UNAVAILABLE_ROUTINE_CONTENT' }));
      }
    }
  });

  it.each(['RLL', 'ST'])('distinguishes an explicitly empty %s body from an omitted body', type => {
    const decoded = envelope(owner('program', routine(type, body(type))));
    const omitted = envelope(owner('program', routine(type, '')));
    const empty = envelope(owner('program', routine(type, `<${type}Content/>`)));
    for (const [previous, current] of [[decoded, omitted], [omitted, decoded]]) {
      const result = parity(previous, current);
      expectNoTypedChanges(result.typed);
      expect(result.typed?.programs).toEqual([]);
    }
    const result = parity(decoded, empty), change = result.typed?.programs[0].routineDiffs[0];
    expect(change?.bodyComparison).toBeUndefined();

    if (type === 'RLL') expect(change?.rungDiffs).toMatchObject([{ kind: 'removed', oldRung: { raw: 'NOP();' } }]);
    else expect(change?.stDiff?.newText).toBe('');
  });

  it.each(['previous', 'current'])('keeps same-name opaque routines scoped to their owning program on the %s side', side => {
    const opaque = '<EncodedData EncodedType="Routine" Name="Logic">opaque</EncodedData>';
    const decoded = routine('RLL', body('RLL'));
    const previous = envelope('<Programs><Program Name="A"><Routines>' + opaque + '</Routines></Program>'
      + '<Program Name="B"><Routines/></Program></Programs>' + owner('aoi', '', 'A'));
    const current = envelope('<Programs><Program Name="A"><Routines>' + decoded + '</Routines></Program>'
      + '<Program Name="B"><Routines>' + decoded + '</Routines></Program></Programs>' + owner('aoi', decoded, 'A'));
    const result = side === 'previous' ? parity(previous, current) : parity(current, previous);
    const change = side === 'previous' ? 'added' : 'removed';
    expect(result.typed?.programs.map(program => program.name)).toEqual(['B']);
    expect(result.typed?.programs[0].routineDiffs).toMatchObject([{ name: 'Logic', kind: change }]);
    expect(result.typed?.aois[0]).toMatchObject({ name: 'A', routineDiffs: [{ name: 'Logic', kind: change }] });

    expect(result.coverage.limits).toContainEqual(expect.objectContaining({ code: 'UNAVAILABLE_RESOURCE_CONTENT', revision: side }));
  });

  it('treats proven absence separately from unreadable or failed present revisions', () => {
    const revision = parsed(day('previous'));
    freeze(revision);
    for (const [oldRevision, newRevision, kind] of [
      [{ state: 'absent' }, revision, 'added'], [revision, { state: 'absent' }, 'removed'],
    ] as const) {
      const result = diffParsedDocuments(oldRevision, newRevision);
      expect(result.coverage.typed).toBe('available');
      expect(result.typed?.programs).toMatchObject([{ kind }]);
      const name = result.typed?.controllerInfo.changes.find(change => change.property === 'name');
      expect(kind === 'added' ? name?.oldValue : name?.newValue).toBeUndefined();
    }
    for (const other of [
      { state: 'unavailable', reason: 'Failed to read this revision.' },
      { state: 'present', parseResult: { success: false, status: 'failed' } },
      { state: 'present', parseResult: { success: true } },
    ] as const) for (const [oldRevision, newRevision, side] of [[other, revision, 'previous'], [revision, other, 'current']] as const) {
      freeze(other);
      const result = diffParsedDocuments(oldRevision, newRevision);
      expect(result.typed).toBeUndefined(); expect(result.coverage.typed).toBe('unavailable');
      expect(result.coverage.limits).toContainEqual(expect.objectContaining({ revision: side,
        code: other.state === 'unavailable' ? 'UNAVAILABLE_REVISION' : 'PARSE_FAILED' }));
    }
    expectNoTypedChanges(diffParsedDocuments({ state: 'absent' }, { state: 'absent' }).typed);
  });

  it('retains partial/opaque-target, task-assignment and incomplete FBD coverage restrictions', () => {
    const encoded = read('encoded-aoi-v35');
    expect(parity(encoded, encoded).typed).toBeUndefined();
    expect(parity(encoded, encoded).coverage.limits).toContainEqual(expect.objectContaining({ code: 'OPAQUE_EXPORT_TARGET' }));
    const partial = parsed(day('previous'));
    if (partial.state !== 'present') throw new Error('Missing parsed revision');
    partial.parseResult = { ...partial.parseResult, status: 'partial' };
    expect(diffParsedDocuments(partial, parsed(day('previous'))).coverage.limits)
      .toContainEqual(expect.objectContaining({ code: 'PARTIAL_PARSE', revision: 'previous' }));
    const task = read('task-scheduling-v35'), inconsistent = task.replace('ExecutingTaskName="MainTask"', 'ExecutingTaskName="Other"');
    expect(parity(task, inconsistent).coverage.limits).toContainEqual(expect.objectContaining({ code: 'INCONSISTENT_TASK_ASSIGNMENT', revision: 'current' }));
    const fbd = read('fbd-level-control-v35'), ambiguous = fbd.replace('OCon ID="1"', 'OCon ID="0"');
    expect(ambiguous).not.toBe(fbd);
    expect(parity(fbd, ambiguous).coverage.limits).toContainEqual(expect.objectContaining({ code: 'INCOMPLETE_FBD_MATCH' }));
  });

  it.each([false, true])('retains the FBD matching reason alongside strict unavailable-body fallback: reverse=%s', reverse => {
    const source = read('fbd-level-control-v35'), ambiguous = source.replace('OCon ID="1"', 'OCon ID="0"');
    expect(ambiguous).not.toBe(source);
    const result = reverse ? parity(ambiguous, source) : parity(source, ambiguous);
    expect(result.coverage.limits).toEqual(expect.arrayContaining([
      expect.objectContaining({ code: 'INCOMPLETE_FBD_MATCH' }),
      expect.objectContaining({ code: 'UNAVAILABLE_ROUTINE_CONTENT', revision: reverse ? 'previous' : 'current',
        sourcePath: '/RSLogix5000Content/Controller[1]/Programs[1]/Program[1]/Routines[1]/Routine[1]' }),
    ]));
    expect(result.typed?.programs).toEqual([]);
    expectNoTypedChanges(result.typed);
  });

  it.each(['identical', 'formatting'])('preserves the synchronous %s single-file wrapper and its source-only limit order', style => {
    const source = day('previous'), current = style === 'identical' ? source : `${source.replace(/\r?\n/g, '\r\n')}\r\n`;
    const oldInput = Object.freeze(present(source)), newInput = Object.freeze(present(current));
    const result = publicApi.diffDocuments(oldInput, newInput);
    expect(result).not.toBeInstanceOf(Promise);
    expect(result.source).toEqual({ status: style === 'identical' ? 'identical' : 'different', fidelity: 'decoded-text' });
    expect(result.oldRevision).toMatchObject({ state: 'present', source, parseResult: { success: true } });
    expect(result.newRevision).toMatchObject({ state: 'present', source: current, parseResult: { success: true } });
    expect(result.coverage.limits.slice(0, 2).map(limit => limit.code)).toEqual(['NORMALIZED_FIELDS_ONLY', 'SOURCE_TEXT_ONLY']);
    expectNoTypedChanges(result.typed);
    expect(parity(source, current).coverage.limits.some(limit => limit.code === 'SOURCE_TEXT_ONLY')).toBe(false);
    expect(publicApi).not.toHaveProperty('diffParsedDocuments');
  });
});
