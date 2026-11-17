import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { diffControllers, parseString } from '../../src';
import type { NormalizedController, NormalizedTask, TaskDiff } from '../../src';

function task(name: string, overrides: Partial<NormalizedTask> = {}): NormalizedTask {
  return { name, type: 'Periodic', scheduledProgramNames: [], ...overrides };
}

function controller(tasks: NormalizedTask[]): NormalizedController {
  return {
    name: 'Controller', programs: [], tasks, tags: [], aois: [], modules: [],
    dataTypes: [], trends: [], quickWatchLists: [],
  };
}

function compare(oldTasks: NormalizedTask[], newTasks: NormalizedTask[]) {
  return diffControllers(controller(oldTasks), controller(newTasks));
}

const fixture = (version: string) => readFileSync(
  new URL(`../fixtures/l5x/task-scheduling-v${version}.L5X`, import.meta.url), 'utf8',
);

describe('task comparison through the public API', () => {
  it('matches unchanged tasks by name independently of declaration order', () => {
    const first = task('First', { rate: 10, scheduledProgramNames: ['A', 'B'] });
    const second = task('Second', { type: 'Event', event: { trigger: 'EVENT', tag: 'Trigger' } });
    const diff = compare([first, second], [structuredClone(second), structuredClone(first)]);

    expect(diff.tasks).toEqual([]);
    expect(diff.summary.tasks).toEqual({ added: 0, removed: 0, modified: 0 });
    expect(diff.summary.totalChanges).toBe(0);
  });

  it('retains original task references for additions and removals', () => {
    const oldTask = task('Old', { rate: 10 });
    const newTask = task('New', { rate: 20 });
    const diff = compare([oldTask], [newTask]);
    const entries: TaskDiff[] = diff.tasks;

    expect(entries.map(({ name, kind }) => ({ name, kind }))).toEqual([
      { name: 'New', kind: 'added' }, { name: 'Old', kind: 'removed' },
    ]);
    expect(entries[0].newTask).toBe(newTask);
    expect(entries[1].oldTask).toBe(oldTask);
    expect(diff.summary.tasks).toEqual({ added: 1, removed: 1, modified: 0 });
    expect(diff.summary.totalChanges).toBe(2);
  });

  it.each<[keyof NormalizedTask, unknown, unknown]>([
    ['type', 'Periodic', 'Event'],
    ['description', 'Before', 'After'],
    ['rate', 10, 20],
    ['priority', 1, 2],
    ['watchdog', 100, 200],
    ['disableUpdateOutputs', false, true],
    ['inhibited', false, true],
    ['verified', false, true],
    ['class', 'Standard', 'Safety'],
    ['event', { trigger: 'EVENT' }, { trigger: 'Motion Group Execution' }],
    ['event', { tag: 'Before' }, { tag: 'After' }],
    ['event', { timeoutEnabled: false }, { timeoutEnabled: true }],
    ['scheduledProgramNames', ['A'], ['A', 'B']],
  ])('reports changes to %s with old and new values', (property, oldValue, newValue) => {
    const diff = compare(
      [task('Task', { [property]: oldValue })],
      [task('Task', { [property]: newValue })],
    );

    expect(diff.tasks).toHaveLength(1);
    expect(diff.tasks[0].propertyChanges).toEqual([{ property, oldValue, newValue }]);
    expect(diff.summary.tasks.modified).toBe(1);
    expect(diff.summary.totalChanges).toBe(1);
  });

  it('counts a task once when several settings and the schedule change', () => {
    const oldTask = task('Task', { rate: 10, priority: 1, scheduledProgramNames: ['A', 'B'] });
    const newTask = task('Task', { rate: 20, priority: 2, scheduledProgramNames: ['B', 'A'] });
    const diff = compare([oldTask], [newTask]);

    expect(diff.tasks[0].oldTask).toBe(oldTask);
    expect(diff.tasks[0].newTask).toBe(newTask);
    expect(diff.tasks[0].propertyChanges).toHaveLength(3);
    expect(diff.summary.tasks).toEqual({ added: 0, removed: 0, modified: 1 });
    expect(diff.summary.totalChanges).toBe(1);
  });

  it('reports schedule order independently of membership', () => {
    const diff = compare(
      [task('Task', { scheduledProgramNames: ['A', 'B'] })],
      [task('Task', { scheduledProgramNames: ['B', 'A'] })],
    );

    expect(diff.tasks[0].propertyChanges).toEqual([{
      property: 'scheduledProgramNames', oldValue: ['A', 'B'], newValue: ['B', 'A'],
    }]);
    expect(diff.summary.tasks.modified).toBe(1);
    expect(diff.summary.totalChanges).toBe(1);
  });

  it('distinguishes absent settings from explicit zero and false', () => {
    const diff = compare([task('Task')], [task('Task', { rate: 0, inhibited: false })]);

    expect(diff.tasks[0].propertyChanges).toEqual([
      { property: 'rate', oldValue: undefined, newValue: 0 },
      { property: 'inhibited', oldValue: undefined, newValue: false },
    ]);
  });

  it('ignores event object key order', () => {
    const diff = compare(
      [task('Task', { event: { trigger: 'EVENT', tag: 'Trigger', timeoutEnabled: false } })],
      [task('Task', { event: { timeoutEnabled: false, tag: 'Trigger', trigger: 'EVENT' } })],
    );

    expect(diff.tasks).toEqual([]);
    expect(diff.summary.totalChanges).toBe(0);
  });

  it('reserves unique unchanged task signatures and retains unresolved duplicates', () => {
    const first = task('Task', { rate: 10 });
    const second = task('Task', { rate: 20 });
    const edited = task('Task', { rate: 30 });
    expect(compare([first, second], [second, first]).tasks).toEqual([]);
    const diff = compare([first, second], [edited, first]);

    expect(diff.tasks).toEqual([]);
    expect(diff.correspondence).toEqual([{ collection: 'tasks', key: 'Task', reason: 'duplicate-key', oldItems: [second], newItems: [edited] }]);
    expect(diff.summary.tasks.modified).toBe(0);
    const fewer = compare([first, first], [first]), more = compare([first], [first, first]);
    expect(fewer.summary.tasks.removed).toBe(0);
    expect(fewer.correspondence![0].oldItems).toEqual([first, first]);
    expect(fewer.correspondence![0].newItems).toEqual([first]);
    expect(more.summary.tasks.added).toBe(0);
    expect(more.correspondence![0].oldItems).toEqual([first]);
    expect(more.correspondence![0].newItems).toEqual([first, first]);
  });

  it.each(['33', '34', '35'])('compares parsed v%s task settings and order', (version) => {
    const source = fixture(version);
    const oldResult = parseString(source, 'l5x');
    const newResult = parseString(source.replace('Rate="100"', 'Rate="200"').replace(
      '<ScheduledProgram Name="PeriodicProgramA" /><ScheduledProgram Name="PeriodicProgramB" />',
      '<ScheduledProgram Name="PeriodicProgramB" /><ScheduledProgram Name="PeriodicProgramA" />',
    ), 'l5x');
    expect(oldResult.status).toBe('complete');
    expect(newResult.status).toBe('complete');
    const diff = diffControllers(oldResult.data!, newResult.data!);

    expect(diff.tasks).toMatchObject([{
      name: 'PeriodicTask', kind: 'modified', propertyChanges: [
        { property: 'rate', oldValue: 100, newValue: 200 },
        {
          property: 'scheduledProgramNames',
          oldValue: ['PeriodicProgramA', 'PeriodicProgramB'],
          newValue: ['PeriodicProgramB', 'PeriodicProgramA'],
        },
      ],
    }]);
    expect(diff.summary.tasks.modified).toBe(1);
    expect(diff.summary.totalChanges).toBe(1);
  });

  it('excludes preserved task scan metadata from semantic comparison', () => {
    const source = fixture('35');
    const oldResult = parseString(source, 'l5x');
    const newResult = parseString(source.replace('LastScanTime="12"', 'LastScanTime="25"'), 'l5x');
    expect(oldResult.status).toBe('complete');
    expect(newResult.status).toBe('complete');
    const diff = diffControllers(oldResult.data!, newResult.data!);

    expect(diff.tasks).toEqual([]);
    expect(diff.summary.totalChanges).toBe(0);
  });
});
