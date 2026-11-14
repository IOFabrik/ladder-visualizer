import { describe, expect, it } from 'vitest';
import { indexExplodedPreview, loadExplodedPreviewProperties } from '../../src';
import { fixture, root } from './selected-declaration-fixtures';
import { propertyPreview } from './selected-property-fixtures';

describe('selected property assignment evidence', () => {
  it.each([
    '<ScheduledPrograms xmlns="urn:foreign"><ScheduledProgram Name="MainProgram"/></ScheduledPrograms>',
    '<ScheduledPrograms><v:ScheduledProgram xmlns:v="urn:foreign" Name="MainProgram"/></ScheduledPrograms>',
    '<ScheduledPrograms><EncodedData>opaque schedule</EncodedData></ScheduledPrograms>',
    '<ScheduledPrograms><![CDATA[opaque schedule]]></ScheduledPrograms>',
    '<ScheduledPrograms>\u00a0</ScheduledPrograms>',
  ])('keeps unsupported task schedules unavailable when selecting a healthy program: %s', async schedule => {
    const taskPath = `${root}/Tasks/MainTask.xml`;
    const input = propertyPreview(fixture('task-scheduling-v35'), {
      [taskPath]: `<Task Name="MainTask" Type="CONTINUOUS">${schedule}</Task>`,
    });
    const index = await indexExplodedPreview(input.source);
    expect(index.available).toBe(true);
    expect(index.diagnostics).toContainEqual(expect.objectContaining({ code: 'INVALID_PREVIEW_METADATA', path: taskPath }));
    input.reads.length = 0;
    const entry = index.propertyEntries?.find(item => item.kind === 'program' && item.name === 'MainProgram');
    expect(entry).toBeDefined();
    const result = await loadExplodedPreviewProperties(input.source, index, entry!);
    expect(result.model?.kind).toBe('program');
    expect(result.assignmentContext?.available).toBe(false);
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'UNAVAILABLE_PREVIEW_TASK_CONTEXT' }));
    expect(input.reads).toEqual([]);
    expect(input.projections.map(item => item.kind)).toEqual(['program']);
  });

  it.each(['', '<ScheduledPrograms/>', '<ScheduledPrograms> \n </ScheduledPrograms>'])('retains explicit empty schedules: %s', async schedule => {
    const taskPath = `${root}/Tasks/MainTask.xml`;
    const input = propertyPreview(fixture('task-scheduling-v35'), {
      [taskPath]: `<Task Name="MainTask" Type="CONTINUOUS">${schedule}</Task>`,
    });
    const index = await indexExplodedPreview(input.source);
    expect(index.tasks.find(task => task.name === 'MainTask')?.scheduledPrograms).toEqual([]);
    expect(index.diagnostics).not.toContainEqual(expect.objectContaining({ code: 'INVALID_PREVIEW_METADATA', path: taskPath }));
  });
});
