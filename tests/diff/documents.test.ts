import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { diffDocuments, type DocumentRevisionInput } from '../../src';

const read = (name: string) => readFileSync(join(__dirname, '../fixtures/l5x', `${name}.L5X`), 'utf8');
const present = (source: string): DocumentRevisionInput => ({ state: 'present', source });
const compare = (oldSource: string, newSource: string) => diffDocuments(present(oldSource), present(newSource));
const routineDocument = (type: string, body: string) => `
  <RSLogix5000Content SchemaRevision="1.0" SoftwareRevision="35.01" TargetName="C" TargetType="Controller" ContainsContext="false">
    <Controller Name="C"><Programs><Program Name="P"><Routines>
      <Routine Name="Logic" Type="${type}">${body}</Routine>
    </Routines></Program></Programs></Controller>
  </RSLogix5000Content>`;

describe('document comparison through the public library', () => {
  it('keeps exact source and its own parse result together without claiming equivalence', () => {
    const source = read('controller-rll-v35');
    const result = compare(source, source);
    expect(result.source).toEqual({ status: 'identical', fidelity: 'decoded-text' });
    expect(result.oldRevision).toMatchObject({ state: 'present', source,
      parseResult: { success: true, data: { source: { softwareRevision: '35.01', targetType: 'Controller' } } } });
    expect(result.typed?.summary.totalChanges).toBe(0);
    expect(result.coverage.complete).toBe(false);
    expect(result.coverage.limits.map(item => item.code)).toContain('NORMALIZED_FIELDS_ONLY');
  });

  it.each([
    ['whitespace', (text: string) => `${text}\n`],
    ['line endings', (text: string) => text.replaceAll('\n', '\r\n')],
    ['comment', (text: string) => text.replace('<Controller ', '<!-- source comment -->\n<Controller ')],
    ['attribute order', (text: string) => text.replace('Name="Main" Type="RLL"', 'Type="RLL" Name="Main"')],
    ['CDATA spelling', (text: string) => text.replace('<![CDATA[ADD(ControllerState.Count,1,ControllerState.Count);]]>', 'ADD(ControllerState.Count,1,ControllerState.Count);')],
  ])('retains %s differences with zero typed changes', (_label, edit) => {
    const source = read('controller-rll-v35');
    const changed = edit(source);
    expect(changed).not.toBe(source);
    const result = compare(source, changed);
    expect(result.typed?.summary.totalChanges).toBe(0);
    expect(result.source.status).toBe('different');
  });

  it.each([
    ['controller-configuration-v35', 'TimeSlice="20"', 'TimeSlice="21"'],
    ['trends-watch-lists-v35', 'Name="Minimal"', 'Name="RenamedTrend"'],
    ['trends-watch-lists-v35', 'Name="Empty"', 'Name="RenamedWatchList"'],
    ['sfc-raw-v35', 'Timer := 100;', 'Timer := 200;'],
    ['protected-routine-v35', 'synthetic-protected-content-marker', 'other-opaque-content'],
    ['encoded-mixed-v35', 'aoi-payload', 'other-aoi-payload'],
  ])('keeps source-only changes inspectable for %s', (fixture, from, to) => {
    const source = read(fixture);
    expect(source).toContain(from);
    const changed = source.replace(from, to);
    const result = compare(source, changed);
    expect(result.typed?.summary.totalChanges).toBe(0);
    expect(result.source.status).toBe('different');
    expect(result.newRevision).toMatchObject({ source: changed });
  });

  it('keeps original source accessible when typed and SFC edits coexist', () => {
    const source = read('sfc-raw-v35');
    const changed = source.replace('Timer := 100;', 'Timer := 200;').replace('XIC(Ready)', 'XIO(Ready)');
    const result = compare(source, changed);
    expect(result.source.status).toBe('different');
    expect(result.typed?.programs[0].routineDiffs[0].oldRoutine?.name).toBe('Ladder');
    expect(result.typed?.summary.routines.modified).toBe(1);
    expect(result.typed?.summary.rungs.modified).toBe(1);
    expect(result.coverage.limits.some(item => item.code === 'UNAVAILABLE_ROUTINE_CONTENT')).toBe(true);
  });

  it('does not add source differences to the typed task count', () => {
    const source = read('task-scheduling-v35');
    const changed = source.replace('Priority="5"', 'Priority="7"');
    expect(changed).not.toBe(source);
    const result = compare(source, changed);
    expect(result.source.status).toBe('different');
    expect(result.typed?.tasks).toHaveLength(1);
    expect(result.typed?.summary.tasks.modified).toBe(1);
    expect(result.typed?.summary.totalChanges).toBe(1);
  });

  it('compares a known absent file as added or removed', () => {
    const source = present(read('controller-rll-v35'));
    const added = diffDocuments({ state: 'absent' }, source);
    const removed = diffDocuments(source, { state: 'absent' });
    expect(added.source.status).toBe('different');
    expect(added.typed?.programs.every(item => item.kind === 'added')).toBe(true);
    expect(removed.typed?.programs.every(item => item.kind === 'removed')).toBe(true);
    expect(added.typed?.controllerInfo.changes.find(item => item.property === 'name')?.oldValue).toBeUndefined();
    expect(removed.typed?.controllerInfo.changes.find(item => item.property === 'name')?.newValue).toBeUndefined();
    expect(diffDocuments({ state: 'absent' }, { state: 'absent' }).source.status).toBe('identical');
  });

  it('does not fabricate deletions from unreadable input, parse failure or an empty file', () => {
    const source = present(read('controller-rll-v35'));
    for (const newRevision of [
      { state: 'unavailable', reason: 'The current version could not be read.' } as const,
      present('<broken'), present(''),
    ]) {
      const result = diffDocuments(source, newRevision);
      expect(result.typed).toBeUndefined();
      expect(result.coverage.typed).toBe('unavailable');
      expect(result.source.status).toBe(newRevision.state === 'unavailable' ? 'unavailable' : 'different');
    }
  });

  it('preserves source inspection independently of parser resource limits', () => {
    const source = read('controller-rll-v35');
    const result = diffDocuments(present(source), present(source), { resourceLimits: { maxSourceBytes: 8 } });
    expect(result.typed).toBeUndefined();
    expect(result.source.status).toBe('identical');
    expect(result.oldRevision).toMatchObject({ source, parseResult: { success: false } });
  });

  it('does not compare an encoded target to a fabricated empty implementation', () => {
    const source = read('encoded-aoi-v35');
    const result = compare(source, source);
    expect(result.source.status).toBe('identical');
    expect(result.typed).toBeUndefined();
    expect(result.coverage.limits.some(item => item.code === 'OPAQUE_EXPORT_TARGET')).toBe(true);
  });

  it('keeps supported scopes comparable when a routine body becomes unavailable', () => {
    // Defensive synthetic transition, not proof of a supported ExternalContent export shape.
    const source = read('sfc-raw-v35');
    const changed = source.replace(/<Routine Name="Ladder"[\s\S]*?<\/Routine>/,
      '<Routine Name="Ladder" Type="Encrypted"><ExternalContent><ExternalRoutineXml>opaque</ExternalRoutineXml></ExternalContent></Routine>')
      .replace('Value := 1;', 'Value := 2;');
    const result = compare(source, changed);
    const routines = result.typed!.programs[0].routineDiffs;
    const opaque = routines.find(item => item.name === 'Ladder')!;
    expect(opaque.bodyComparison).toBe('unavailable');
    expect(opaque.rungDiffs).toBeUndefined();
    expect(opaque.rungAlignment).toBeUndefined();
    expect(result.typed?.summary.rungs.removed).toBe(0);
    expect(routines.find(item => item.name === 'Text')?.stDiff?.newText).toBe('Value := 2;');
  });

  it.each(['RLL', 'ST'])('does not treat an omitted %s body as an empty implementation', type => {
    const body = type === 'RLL' ? 'RLLContent' : 'STContent';
    const source = routineDocument(type, `<${body}>${type === 'RLL'
      ? '<Rung Number="0" Type="N"><Text>NOP();</Text></Rung>'
      : '<Line Number="0">Value := 1;</Line>'}</${body}>`);
    const omitted = source.replace(new RegExp(`<${body}>[\\s\\S]*?</${body}>`), '');
    expect(omitted).not.toBe(source);
    for (const [previous, current] of [[source, omitted], [omitted, source]]) {
      const result = compare(previous, current);
      expect(result.typed?.programs).toEqual([]);
      expect(result.typed?.summary.totalChanges).toBe(0);
      expect(result.coverage.limits).toContainEqual(expect.objectContaining({
        code: 'UNAVAILABLE_ROUTINE_CONTENT',
      }));
    }
  });

  it.each(['RLL', 'ST'])('still compares an explicitly empty %s body', type => {
    const body = type === 'RLL' ? 'RLLContent' : 'STContent';
    const source = routineDocument(type, `<${body}>${type === 'RLL'
      ? '<Rung Number="0" Type="N"><Text>NOP();</Text></Rung>'
      : '<Line Number="0">Value := 1;</Line>'}</${body}>`);
    const empty = source.replace(new RegExp(`<${body}>[\\s\\S]*?</${body}>`), `<${body} />`);
    const result = compare(source, empty);
    expect(result.typed?.summary.routines.modified).toBe(1);
    const routine = result.typed?.programs[0].routineDiffs[0];
    expect(routine?.bodyComparison).toBeUndefined();
    if (type === 'RLL') expect(routine?.summary?.rungsRemoved).toBe(1);
    else expect(routine?.stDiff?.newText).toBe('');
  });

  it.each(['program', 'aoi'])('retains %s routine header edits when the body is omitted', owner => {
    let source = routineDocument('RLL', '<RLLContent><Rung Number="0" Type="N"><Text>NOP();</Text></Rung></RLLContent>');
    if (owner === 'aoi') source = source
      .replace('<Programs><Program Name="P">', '<AddOnInstructionDefinitions><AddOnInstructionDefinition Name="P">')
      .replace('</Program></Programs>', '</AddOnInstructionDefinition></AddOnInstructionDefinitions>');
    const omitted = source.replace(/<RLLContent>[\s\S]*?<\/RLLContent>/, '<Description>Changed header</Description>');
    for (const [previous, current] of [[source, omitted], [omitted, source]]) {
      const result = compare(previous, current);
      const diffs = owner === 'program' ? result.typed?.programs : result.typed?.aois;
      expect(diffs).toHaveLength(1);
      expect(diffs?.[0].routineDiffs).toMatchObject([{
        name: 'Logic', kind: 'modified', bodyComparison: 'unavailable',
        propertyChanges: [expect.objectContaining({ property: 'description' })],
      }]);
      expect(diffs?.[0].routineDiffs?.[0].rungDiffs).toBeUndefined();
      expect(result.typed?.summary.rungs).toEqual({ added: 0, removed: 0, modified: 0 });
    }
  });

  it.each(['previous', 'current'])('does not invent additions or removals beside mixed encoded content on the %s side', side => {
    const source = read('encoded-mixed-v35');
    const decoded = source.replace(/<EncodedData EncodedType="Routine" Name="OpaqueRLL"[\s\S]*?<\/EncodedData>/,
      '<Routine Name="OpaqueRLL" Type="RLL"><RLLContent><Rung Number="0" Type="N"><Text>NOP();</Text></Rung></RLLContent></Routine>')
      .replace(/<EncodedData EncodedType="AddOnInstructionDefinition"[\s\S]*?<\/EncodedData>/,
        '<AddOnInstructionDefinition Name="OpaqueAOI" Class="Standard" Revision="1.0"><Routines><Routine Name="Logic" Type="RLL"><RLLContent><Rung Number="0" Type="N"><Text>NOP();</Text></Rung></RLLContent></Routine></Routines></AddOnInstructionDefinition>');
    const result = side === 'current' ? compare(decoded, source) : compare(source, decoded);
    expect(result.source.status).toBe('different');
    expect(result.typed?.summary.totalChanges).toBe(0);
    expect(result.typed?.programs).toEqual([]);
    expect(result.typed?.aois).toEqual([]);
    expect(result.coverage.limits.some(item => item.code === 'UNAVAILABLE_RESOURCE_CONTENT')).toBe(true);
  });

  it('retains decoded additions when a same-name opaque wrapper exists only in that revision', () => {
    const source = read('encoded-mixed-v35');
    const previous = source.replace(/<EncodedData EncodedType="Routine" Name="OpaqueRLL"[\s\S]*?<\/EncodedData>/, '');
    const current = source.replace('</Routines>', '<Routine Name="OpaqueRLL" Type="RLL"><RLLContent><Rung Number="0" Type="N"><Text>NOP();</Text></Rung></RLLContent></Routine></Routines>');
    const result = compare(previous, current);
    expect(result.typed?.programs[0].routineDiffs).toMatchObject([{ name: 'OpaqueRLL', kind: 'added' }]);
    expect(result.typed?.summary.routines.added).toBe(1);
    const reverse = compare(current, previous);
    expect(reverse.typed?.summary.routines.removed).toBe(1);
  });

  it('does not confuse controller opaque tags with program-scoped decoded tags', () => {
    const source = read('encoded-mixed-v35').replace('<Programs>', '<Tags><EncodedData EncodedType="Tag" Name="Shared"><![CDATA[opaque]]></EncodedData></Tags><Programs>');
    const current = source.replace('<Program Name="MainProgram">', '<Program Name="MainProgram"><Tags><Tag Name="Shared" TagType="Base" DataType="BOOL" /></Tags>');
    const result = compare(source, current);
    expect(result.typed?.programs[0].tagDiffs).toMatchObject([{ name: 'Shared', kind: 'added' }]);
    expect(result.typed?.summary.tags.added).toBe(1);
  });

  it('does not use wrappers nested inside opaque content as controller-level identities', () => {
    // Defensive synthetic nesting, not a supported export-shape claim.
    const source = read('encoded-mixed-v35').replace('<Programs>', '<Tags><Tag Name="Shared" TagType="Base" DataType="BOOL" /></Tags><Programs>');
    const current = source.replace('<Tags><Tag Name="Shared" TagType="Base" DataType="BOOL" /></Tags>', '')
      .replace('<![CDATA[aoi-payload]]>', '<![CDATA[aoi-payload]]><Tags><EncodedData EncodedType="Tag" Name="Shared"><![CDATA[nested]]></EncodedData></Tags>');
    const result = compare(source, current);
    expect(result.typed?.tags).toMatchObject([{ name: 'Shared', kind: 'removed' }]);
    expect(result.typed?.summary.tags.removed).toBe(1);
  });
});
