import { describe, expect, it } from 'vitest';
import { loadExplodedPreviewProperties } from '../../src';
import { fixture, root } from './selected-declaration-fixtures';
import { indexedProperties } from './selected-property-fixtures';

describe('selected property identity and partial coverage', () => {
  it.each([['program', 'duplicate'], ['aoi', 'duplicate'], ['program', 'namespace'], ['aoi', 'namespace']] as const)(
    'keeps %s %s owner identity unavailable before a property projection', async (kind, failure) => {
      const collection = kind === 'program' ? 'Programs' : 'AddOnInstructionDefinitions';
      const tag = kind === 'program' ? 'Program' : 'AddOnInstructionDefinition';
      const path = `${root}/${collection}/PhysicalA/PhysicalA.xml`;
      const input = await indexedProperties(fixture('task-scheduling-v35'), {
        [path]: `<${tag} Name="Duplicate"${failure === 'namespace' ? ' xmlns="urn:foreign"' : ''}/>` ,
        ...(failure === 'duplicate' ? { [`${root}/${collection}/PhysicalB/PhysicalB.xml`]: `<${tag} Name="Duplicate"/>` } : {}),
      });
      const entry = input.index.propertyEntries.find(entry => entry.kind === kind && entry.sourcePath === path)!;
      const result = await loadExplodedPreviewProperties(input.source, input.index, entry);
      expect(result.model).toBeUndefined();
      expect(result.sourcePath).toBe(path);
      expect(result.diagnostics.length).toBeGreaterThan(0);
      expect(input.projections).toEqual([]);
    },
  );

  it('keeps assignment context unavailable when duplicate actual program names prevent owner identity', async () => {
    const input = await indexedProperties(fixture('task-scheduling-v35'), {
      [`${root}/Programs/A/A.xml`]: '<Program Name="Duplicate"/>',
      [`${root}/Programs/B/B.xml`]: '<Program Name="Duplicate"/>',
    });
    const result = await loadExplodedPreviewProperties(input.source, input.index, input.index.propertyEntries.find(entry => entry.kind === 'task' && entry.name === 'MainTask')!);
    expect(result.model?.kind).toBe('task');
    expect(result.assignmentContext?.available).toBe(false);
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'UNAVAILABLE_PREVIEW_TASK_CONTEXT' }));
  });

  it.each([
    ['task-numeric-overflow-v35', 'task', 'UNSUPPORTED_L5X_TASK_NUMERIC_VALUE', 2],
    ['program-state-numeric-overflow-v35', 'program', 'UNSUPPORTED_L5X_PROGRAM_NUMERIC_VALUE', 4],
  ] as const)('retains existing unsupported numeric coverage for %s', async (file, kind, code, count) => {
    const input = await indexedProperties(fixture(file));
    const result = await loadExplodedPreviewProperties(input.source, input.index, input.index.propertyEntries.find(entry => entry.kind === kind)!);
    expect(result.model?.kind).toBe(kind);
    expect(result.diagnostics.filter(issue => issue.code === code)).toHaveLength(count);
    if (result.model?.kind === 'task') expect(result.model.value).not.toHaveProperty('rate');
    else if (result.model?.kind === 'program') expect(result.model.value.initialStepIndex).toBeUndefined();
    expect(input.projections).toHaveLength(1);
    expect(input.reads).toEqual([]);
  });

  it('keeps a nameless scheduled row out of an empty or shortened task model', async () => {
    const xml = fixture('task-scheduling-v35').replace('<ScheduledProgram Name="MainProgram" />', '<ScheduledProgram />');
    const input = await indexedProperties(xml);
    const result = await loadExplodedPreviewProperties(input.source, input.index, input.index.propertyEntries!.find(entry => entry.kind === 'task' && entry.name === 'MainTask')!);
    expect(result.model).toBeUndefined();
    expect(result.diagnostics.length).toBeGreaterThan(0);
    expect(input.projections).toHaveLength(1);
  });

  it('does not prove unique program assignment after dropping a nameless schedule row', async () => {
    const xml = fixture('task-scheduling-v35').replace('<ScheduledProgram Name="MainProgram" />', '<ScheduledProgram Name="MainProgram" /><ScheduledProgram />');
    const input = await indexedProperties(xml);
    const result = await loadExplodedPreviewProperties(input.source, input.index, input.index.propertyEntries!.find(entry => entry.kind === 'program' && entry.name === 'MainProgram')!);
    expect(result.model?.kind).toBe('program');
    expect(result.assignmentContext?.available).toBe(false);
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'UNAVAILABLE_PREVIEW_TASK_CONTEXT' }));
    expect(input.projections).toHaveLength(1);
  });

  it('does not discard valid assignment evidence because an unrelated declaration has no identity', async () => {
    const path = `${root}/Programs/MainProgram/MainProgram.xml`;
    const input = await indexedProperties(fixture('task-scheduling-v35'), { [path]: '<Program Name="MainProgram" ExecutingTaskName="MainTask"><Parameters><Parameter DataType="DINT" Usage="Input"/></Parameters></Program>' });
    const index = { ...input.index, diagnostics: [...input.index.diagnostics, { code: 'UNAVAILABLE_PREVIEW_ENTITY_IDENTITY', path, message: 'An inline declaration has no name.' }] };
    const result = await loadExplodedPreviewProperties(input.source, index, index.propertyEntries!.find(entry => entry.kind === 'program' && entry.name === 'MainProgram')!);
    expect(result.model?.kind).toBe('program');
    expect(result.assignmentContext?.available).toBe(true);
    expect(result.diagnostics).not.toContainEqual(expect.objectContaining({ code: 'UNAVAILABLE_PREVIEW_TASK_CONTEXT' }));
  });
});
