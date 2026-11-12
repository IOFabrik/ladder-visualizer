import { describe, expect, it } from 'vitest';
import { compareExplodedPreviewProperties, diffControllers, loadExplodedPreviewProperties } from '../../src';
import { fixture, oracle } from '../parsers/selected-declaration-fixtures';
import { indexedProperties, type PropertyKind } from '../parsers/selected-property-fixtures';

const loaded = <T>(result: T) => ({ kind: 'loaded' as const, result });
const absent = { kind: 'absent' as const }, unavailable = { kind: 'unavailable' as const };
async function load(xml: string, kind: PropertyKind, name?: string) {
  const input = await indexedProperties(xml);
  return loadExplodedPreviewProperties(input.source, input.index, input.index.propertyEntries?.find(entry => entry.kind === kind && (!name || entry.name === name))!);
}
const changes = (result: ReturnType<typeof compareExplodedPreviewProperties>) => result.propertyDiffs[0]?.diff.propertyChanges;

describe('selected preview property comparison', () => {
  it('requires a usable selected model before reporting available comparison', () => {
    for (const [previous, current] of [[absent, absent], [absent, unavailable], [unavailable, absent]] as const) {
      const result = compareExplodedPreviewProperties(previous, current);
      expect(result.available).toBe(false);
      expect(result.propertyDiffs).toEqual([]);
    }
  });

  it('reuses supported controller properties without comparing generator metadata or whole projects', async () => {
    const before = fixture('controller-rll-v35');
    const after = before.replace('ProcessorType="1756-L85E"', 'ProcessorType="1756-L83E"').replace('<Controller ', '<Controller ProjectSN="new serial" CommPath="new path" ');
    const previous = await load(before, 'controller'), current = await load(after, 'controller');
    const result = compareExplodedPreviewProperties(loaded(previous), loaded(current));
    expect(result.available).toBe(true);
    expect(changes(result)).toEqual(diffControllers(oracle(before), oracle(after)).controllerInfo.changes);
    expect(result.previous.result).toBe(previous);
    expect(result.current.result).toBe(current);
    expect(result.propertyDiffs[0]).toMatchObject({ kind: 'controller', diff: { kind: 'modified' } });
  });

  it('reuses existing program header flags, hierarchy, and execution properties only', async () => {
    const before = fixture('program-parameters-v33');
    const after = before.replace('Disabled="No"', 'Disabled="Yes"').replace('MainRoutineName="Main"', 'MainRoutineName="Other"').replace('LastScanTime="12"', 'LastScanTime="15"');
    const result = compareExplodedPreviewProperties(loaded(await load(before, 'program')), loaded(await load(after, 'program')));
    expect(changes(result)).toEqual(diffControllers(oracle(before), oracle(after)).programs[0].propertyChanges);
    expect(changes(result)?.map(change => change.property)).toEqual(['mainRoutineName', 'disabled', 'lastScanTime']);
  });

  it('reuses existing AOI header documentation, revision, and execution flags without defaults', async () => {
    const before = fixture('aoi-v35');
    const after = before.replace('Class="Standard" Revision="1.0"', 'Class="Standard" Revision="2.0"').replace('ExecutePrescan="false"', 'ExecutePrescan="true"')
      .replace('Sanitized AOI fixture', 'Changed AOI description').replace('Localized revision note', 'Changed revision note');
    const result = compareExplodedPreviewProperties(loaded(await load(before, 'aoi')), loaded(await load(after, 'aoi')));
    expect(changes(result)).toEqual(diffControllers(oracle(before), oracle(after)).aois[0].propertyChanges);
    expect(changes(result)?.map(change => change.property)).toEqual(['description', 'revision', 'executePrescan', 'revisionNote']);
  });

  it('shows a schedule order change only in its selected task', async () => {
    const before = fixture('task-scheduling-v35');
    const after = before.replace('<ScheduledProgram Name="PeriodicProgramA" /><ScheduledProgram Name="PeriodicProgramB" />', '<ScheduledProgram Name="PeriodicProgramB" /><ScheduledProgram Name="PeriodicProgramA" />');
    const result = compareExplodedPreviewProperties(loaded(await load(before, 'task', 'PeriodicTask')), loaded(await load(after, 'task', 'PeriodicTask')));
    expect(changes(result)).toEqual(diffControllers(oracle(before), oracle(after)).tasks[0].propertyChanges);
    expect(changes(result)).toEqual([{ property: 'scheduledProgramNames', oldValue: ['PeriodicProgramA', 'PeriodicProgramB'], newValue: ['PeriodicProgramB', 'PeriodicProgramA'] }]);
    expect(result.propertyDiffs).toHaveLength(1);
  });

  it('reuses existing module configuration, ports, and connection comparison fields', async () => {
    const before = fixture('module-v33');
    const after = before.replace('Major="3"', 'Major="4"').replace('Address="1"', 'Address="2"').replace('<Module ', '<Module Inhibited="true" ');
    const result = compareExplodedPreviewProperties(loaded(await load(before, 'module')), loaded(await load(after, 'module')));
    expect(changes(result)).toEqual(diffControllers(oracle(before), oracle(after)).modules[0].propertyChanges);
    expect(changes(result)?.map(change => change.property)).toEqual(expect.arrayContaining(['majorRevision', 'slot', 'inhibited', 'ports']));
  });

  it('suppresses program assignment duplication when both exported schedules uniquely agree', async () => {
    const before = fixture('task-scheduling-v35');
    const after = before.replace('Name="MainProgram" ExecutingTaskName="MainTask"', 'Name="MainProgram" ExecutingTaskName="PeriodicTask"')
      .replace('<ScheduledPrograms><ScheduledProgram Name="MainProgram" /></ScheduledPrograms>', '<ScheduledPrograms />')
      .replace('<ScheduledPrograms><ScheduledProgram Name="PeriodicProgramA" />', '<ScheduledPrograms><ScheduledProgram Name="MainProgram" /><ScheduledProgram Name="PeriodicProgramA" />');
    expect(diffControllers(oracle(before), oracle(after)).programs).toEqual([]);
    const result = compareExplodedPreviewProperties(loaded(await load(before, 'program', 'MainProgram')), loaded(await load(after, 'program', 'MainProgram')));
    expect(result.available).toBe(true);
    expect(result.propertyDiffs).toEqual([]);
    expect(result.diagnostics).not.toContainEqual(expect.objectContaining({ code: 'INCONSISTENT_TASK_ASSIGNMENT' }));
  });

  it('retains inconsistent assignment header changes and independent coverage notices', async () => {
    const before = fixture('task-scheduling-v35');
    const after = before.replace('Name="MainProgram" ExecutingTaskName="MainTask"', 'Name="MainProgram" ExecutingTaskName="PeriodicTask"');
    const result = compareExplodedPreviewProperties(loaded(await load(before, 'program', 'MainProgram')), loaded(await load(after, 'program', 'MainProgram')));
    expect(changes(result)).toEqual(diffControllers(oracle(before), oracle(after)).programs[0].propertyChanges);
    expect(changes(result)).toEqual([{ property: 'executingTaskName', oldValue: 'MainTask', newValue: 'PeriodicTask' }]);
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'INCONSISTENT_TASK_ASSIGNMENT' }));
  });

  it('does not duplicate declaration/default or unmodeled source changes in properties', async () => {
    for (const [file, kind, mutate] of [
      ['program-parameters-v33', 'program', (text: string) => text.replace('Value="12.5"', 'Value="25"')],
      ['aoi-v35', 'aoi', (text: string) => text.replace('CDATA[1]', 'CDATA[2]')],
      ['controller-rll-v35', 'controller', (text: string) => text.replace('<RSLogix5000Content ', '<RSLogix5000Content ExportDate="new metadata" ')],
      ['module-v33', 'module', (text: string) => text.replace('<Module ', '<Module VendorOpaque="changed" ')],
    ] as const) {
      const before = fixture(file), after = mutate(before);
      const result = compareExplodedPreviewProperties(loaded(await load(before, kind)), loaded(await load(after, kind)));
      expect(result.available).toBe(true);
      expect(result.propertyDiffs).toEqual([]);
    }
  });

  it('keeps unavailable models out of additions/removals and retains usable zero-change distinction', async () => {
    const result = await load(fixture('task-scheduling-v35'), 'task', 'MainTask');
    expect(compareExplodedPreviewProperties(loaded(result), loaded(result))).toMatchObject({ available: true, propertyDiffs: [], coverage: { previous: 'available', current: 'available' } });
    for (const [previous, current] of [[loaded(result), unavailable], [unavailable, loaded(result)], [loaded({ ...result, model: undefined }), loaded(result)]] as const) {
      expect(compareExplodedPreviewProperties(previous, current)).toMatchObject({ available: false, propertyDiffs: [] });
    }
  });

  it('supports selected additions/removals only through explicit absent states', async () => {
    const result = loaded(await load(fixture('task-scheduling-v35'), 'task', 'MainTask'));
    expect(compareExplodedPreviewProperties(absent, result)).toMatchObject({ available: true, propertyDiffs: [{ kind: 'task', diff: { name: 'MainTask', kind: 'added' } }] });
    expect(compareExplodedPreviewProperties(result, absent)).toMatchObject({ available: true, propertyDiffs: [{ kind: 'task', diff: { name: 'MainTask', kind: 'removed' } }] });
  });

  it('does not pair different property families or infer entity renames', async () => {
    const before = fixture('task-scheduling-v35');
    const after = before.replaceAll('MainTask', 'RenamedTask');
    const previous = loaded(await load(before, 'task', 'MainTask'));
    const renamed = compareExplodedPreviewProperties(previous, loaded(await load(after, 'task', 'RenamedTask')));
    expect(renamed.propertyDiffs.map(change => [change.diff.name, change.diff.kind])).toEqual([['RenamedTask', 'added'], ['MainTask', 'removed']]);
    expect(compareExplodedPreviewProperties(previous, loaded(await load(before, 'program', 'MainProgram')))).toMatchObject({ available: false, propertyDiffs: [] });
  });
});
