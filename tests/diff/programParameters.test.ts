import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { diffControllers, parseString } from '../../src';
import type {
  NormalizedController, NormalizedProgram, NormalizedProgramParameter, NormalizedTask,
} from '../../src';

const parameter = (name: string, overrides: Partial<NormalizedProgramParameter> = {}): NormalizedProgramParameter => ({
  name, dataType: 'DINT', usage: 'Input', scope: 'Program', programName: 'Main', comments: [],
  ...overrides,
});
const program = (overrides: Partial<NormalizedProgram> = {}): NormalizedProgram => ({
  name: 'Main', routines: [], tags: [], localTags: [], parameters: [], ...overrides,
});
const controller = (programs: NormalizedProgram[], tasks: NormalizedTask[] = []): NormalizedController => ({
  name: 'Controller', programs, tasks, tags: [], dataTypes: [], aois: [], modules: [],
});
const task = (name: string, scheduledProgramNames: string[]): NormalizedTask => ({
  name, type: 'Continuous', scheduledProgramNames,
});

describe('program parameter comparison', () => {
  it('reports a name change as removal and addition even when the UID is unchanged', () => {
    const before = parameter('Setpoint', { uid: '42' });
    const after = parameter('Target', { uid: '42' });
    const diff = diffControllers(controller([program({ parameters: [before] })]),
      controller([program({ parameters: [after] })]));
    expect(diff.programs[0].parameterDiffs).toEqual([
      { name: 'Target', kind: 'added', newParameter: after },
      { name: 'Setpoint', kind: 'removed', oldParameter: before },
    ]);
    expect(diff.summary.parameters).toEqual({ added: 1, removed: 1, modified: 0 });
    expect(diff.summary.programs).toEqual({ added: 0, removed: 0, modified: 1 });
    expect(diff.summary.tags).toEqual({ added: 0, removed: 0, modified: 0 });
    expect(diff.summary.totalChanges).toBe(3);
  });

  it('matches parameters only within their owning program', () => {
    const before = [program({ parameters: [parameter('Value')] }), program({ name: 'Other' })];
    const after = [program(), program({ name: 'Other', parameters: [parameter('Value', { programName: 'Other' })] })];
    const diff = diffControllers(controller(before), controller(after));
    expect(diff.programs.map((item) => [item.name, item.parameterDiffs?.[0].kind]))
      .toEqual([['Main', 'removed'], ['Other', 'added']]);
    expect(diff.summary.parameters).toEqual({ added: 1, removed: 1, modified: 0 });
  });

  it('counts a changed parameter once and retains every changed field and revision', () => {
    const before = parameter('Value', { defaultData: { format: 'L5K', text: '7', values: [] } });
    const after = parameter('Value', { dataType: 'REAL', required: false,
      defaultData: { format: 'L5K', text: '9', values: [] } });
    const diff = diffControllers(controller([program({ parameters: [before] })]),
      controller([program({ parameters: [after] })]));
    expect(diff.programs[0].parameterDiffs).toEqual([{
      name: 'Value', kind: 'modified', oldParameter: before, newParameter: after,
      propertyChanges: [
        { property: 'dataType', oldValue: 'DINT', newValue: 'REAL' },
        { property: 'required', oldValue: undefined, newValue: false },
        { property: 'defaultData', oldValue: before.defaultData, newValue: after.defaultData },
      ],
    }]);
    expect(diff.summary.parameters).toEqual({ added: 0, removed: 0, modified: 1 });
  });

  it.each([
    ['uid', '1', '2'], ['parentUid', '1', '2'], ['dataTypeUid', '1', '2'],
    ['tagType', 'Base', 'Alias'], ['dataType', 'DINT', 'BOOL'], ['usage', 'Input', 'Output'],
    ['dimensions', [2, 3], [3, 2]], ['radix', 'Decimal', 'Hex'],
    ['required', true, false], ['visible', false, true], ['constant', false, true],
    ['externalAccess', 'ReadWrite', 'None'], ['verified', true, false],
    ['description', 'Before', 'After'],
    ['comments', [], [{ text: 'Changed', values: ['Changed'], localizedTexts: [] }]],
  ])('compares parameter %s', (property, oldValue, newValue) => {
    const before = parameter('Value', { [property]: oldValue });
    const after = parameter('Value', { [property]: newValue });
    const diff = diffControllers(controller([program({ parameters: [before] })]),
      controller([program({ parameters: [after] })]));
    expect(diff.programs[0].parameterDiffs?.[0].propertyChanges).toEqual([
      { property, oldValue, newValue },
    ]);
    expect(diff.summary.parameters.modified).toBe(1);
  });

  it('reserves unique unchanged declarations and retains edited duplicates as uncertain', () => {
    const first = parameter('Value', { dataType: 'DINT' });
    const second = parameter('Value', { dataType: 'BOOL' });
    const changed = parameter('Value', { dataType: 'REAL' });
    const original = controller([program({ parameters: [first, second] })]);
    expect(diffControllers(original, controller([program({ parameters: [second, first] })]))
      .summary.parameters).toEqual({ added: 0, removed: 0, modified: 0 });
    const diff = diffControllers(original, controller([program({ parameters: [changed, first] })]));
    expect(diff.programs).toEqual([]);
    expect(diff.correspondence).toEqual([{ collection: 'parameters', owner: { kind: 'program', name: 'Main' },
      key: 'Value', reason: 'duplicate-key', oldItems: [second], newItems: [changed] }]);
    expect(diff.summary.parameters).toEqual({ added: 0, removed: 0, modified: 0 });
    expect(diffControllers(original, controller([program({ parameters: [first] })]))
      .summary.parameters.removed).toBe(1);
    expect(diffControllers(controller([program({ parameters: [first] })]), original)
      .summary.parameters.added).toBe(1);
  });

  it('includes parameter details and program snapshots when a program is added or removed', () => {
    const value = program({ parameters: [parameter('Value')] });
    const added = diffControllers(controller([]), controller([value]));
    const removed = diffControllers(controller([value]), controller([]));
    expect(added.programs[0]).toMatchObject({ newProgram: value,
      parameterDiffs: [{ kind: 'added', newParameter: value.parameters[0] }] });
    expect(removed.programs[0]).toMatchObject({ oldProgram: value,
      parameterDiffs: [{ kind: 'removed', oldParameter: value.parameters[0] }] });
    expect(added.summary.parameters.added).toBe(1);
    expect(removed.summary.parameters.removed).toBe(1);
  });

  it('keeps same-name parameters, local declarations and ordinary tags separate', () => {
    const before = program({
      parameters: [parameter('Value')],
      localTags: [{ name: 'Value', dataType: 'DINT', scope: 'Program', programName: 'Main', comments: [] }],
      tags: [{ name: 'Value', tagType: 'Base', dataType: 'DINT', scope: 'Program',
        dimensions: [], comments: [], forceData: [], data: [] }],
    });
    const after = structuredClone(before);
    after.parameters[0].dataType = 'REAL';
    const diff = diffControllers(controller([before]), controller([after]));
    expect(diff.programs[0].parameterDiffs).toHaveLength(1);
    expect(diff.programs[0].tagDiffs).toEqual([]);
    expect(diff.programs[0].localTagDiffs).toBeUndefined();
    expect(diff.summary.parameters.modified).toBe(1);
    expect(diff.summary.tags.modified).toBe(0);
  });

  it('compares structured defaults without treating object-key order as a change', () => {
    const before = parameter('Value', { defaultData: { format: 'Decorated', values: [{
      kind: 'structure', dataType: 'Pair', members: [
        { kind: 'atomic', name: 'A', dataType: 'DINT', value: '7' },
      ],
    }] } });
    const after = parameter('Value', { defaultData: { values: [{
      members: [{ value: '7', dataType: 'DINT', name: 'A', kind: 'atomic' }],
      dataType: 'Pair', kind: 'structure',
    }], format: 'Decorated' } });
    expect(diffControllers(controller([program({ parameters: [before] })]),
      controller([program({ parameters: [after] })])).programs).toEqual([]);
    after.defaultData!.values[0] = { kind: 'structure', dataType: 'Pair', members: [
      { kind: 'atomic', name: 'A', dataType: 'DINT', value: '8' },
    ] };
    const changed = diffControllers(controller([program({ parameters: [before] })]),
      controller([program({ parameters: [after] })]));
    expect(changed.summary.parameters.modified).toBe(1);
    expect(changed.programs[0].parameterDiffs?.[0].propertyChanges).toEqual([
      { property: 'defaultData', oldValue: before.defaultData, newValue: after.defaultData },
    ]);
  });

  it.each(['33', '34', '35'])('compares v%s schema-probe parameter defaults through the public parser', (version) => {
    // These probes test existing normalization, not Studio export provenance.
    const source = readFileSync(new URL(`../fixtures/l5x/program-parameters-v${version}.L5X`, import.meta.url), 'utf8');
    const result = parseString(source, 'l5x');
    expect(result.data).toBeDefined();
    const value = result.data!.programs[0].parameters[0];
    const renamed = structuredClone(result.data!);
    renamed.programs[0].parameters[0].name += 'Renamed';
    const renameDiff = diffControllers(result.data!, renamed);
    expect(renameDiff.summary.parameters).toEqual({ added: 1, removed: 1, modified: 0 });
    const changed = structuredClone(result.data!);
    changed.programs[0].parameters[0].defaultData = { format: 'L5K', text: '99', values: [] };
    const diff = diffControllers(result.data!, changed);
    expect(diff.programs[0].parameterDiffs?.[0]).toMatchObject({ oldParameter: value,
      propertyChanges: [expect.objectContaining({ property: 'defaultData' })] });
    expect(diff.summary.parameters).toEqual({ added: 0, removed: 0, modified: 1 });
  });
});

describe('program properties and task assignment ownership', () => {
  it.each([
    ['uid', '1', '2'], ['parentUid', '1', '2'], ['useAsFolder', false, true],
    ['programType', 'Normal', 'EquipmentPhase'], ['description', 'Before', 'After'],
    ['mainRoutineName', 'Main', 'Next'], ['preStateRoutineName', 'Prepare', 'Next'],
    ['faultRoutineName', 'Fault', 'Next'], ['testEdits', false, true], ['verified', true, false],
    ['editsExist', false, true], ['disabled', false, true], ['initialStepIndex', 0, 2],
    ['initialState', 'Idle', 'Stopped'], ['completeStateIfNotImplemented', 'NoAction', 'StateComplete'],
    ['lossOfCommunicationCommand', 'None', 'Stop'], ['externalRequestAction', 'None', 'Clear'],
    ['equipmentId', 1, 2], ['recipePhaseNames', 'Fill', 'Mix'], ['lastScanTime', 0, 20],
    ['maxScanTime', 10, 30], ['synchronizeRedundancyDataAfterExecution', false, true],
  ])('compares program %s without requiring routine or tag changes', (property, oldValue, newValue) => {
    const before = program({ [property]: oldValue });
    const after = program({ [property]: newValue });
    const diff = diffControllers(controller([before]), controller([after]));
    expect(diff.programs).toEqual([{
      name: 'Main', kind: 'modified', oldProgram: before, newProgram: after,
      routineDiffs: [], tagDiffs: [], propertyChanges: [{ property, oldValue, newValue }],
    }]);
    expect(diff.summary.programs.modified).toBe(1);
    expect(diff.summary.parameters.modified).toBe(0);
  });

  it('retains an omitted optional boolean as absent rather than false', () => {
    const diff = diffControllers(controller([program()]), controller([program({ verified: false })]));
    expect(diff.programs[0].propertyChanges).toEqual([
      { property: 'verified', oldValue: undefined, newValue: false },
    ]);
  });

  it('lets task schedules own a coherent program reassignment in both revisions', () => {
    const before = controller([program({ executingTaskName: 'A' })], [task('A', ['Main']), task('B', [])]);
    const after = controller([program({ executingTaskName: 'B' })], [task('A', []), task('B', ['Main'])]);
    const diff = diffControllers(before, after);
    expect(diff.programs).toEqual([]);
    expect(diff.summary.programs.modified).toBe(0);
    expect(diff.tasks).toHaveLength(2);
  });

  it.each([
    ['no task context', []],
    ['contradictory context', [task('Other', ['Main'])]],
    ['duplicate scheduled references', [task('A', ['Main', 'Main'])]],
    ['duplicate task names', [task('A', ['Main']), task('A', [])]],
  ])('compares the declaration locally with %s', (_case, oldTasks) => {
    const before = controller([program({ executingTaskName: 'A' })], oldTasks);
    const after = controller([program({ executingTaskName: 'B' })], [task('B', ['Main'])]);
    const diff = diffControllers(before, after);
    expect(diff.programs[0].propertyChanges).toEqual([
      { property: 'executingTaskName', oldValue: 'A', newValue: 'B' },
    ]);
  });

  it('retains ambiguous program declarations without inferring their task assignment edits', () => {
    const before = controller([program({ executingTaskName: 'A' }), program()], [task('A', ['Main'])]);
    const after = controller([program({ executingTaskName: 'B' }), program()], [task('B', ['Main'])]);
    const diff = diffControllers(before, after);
    expect(diff.programs).toEqual([]);
    expect(diff.correspondence).toEqual([{ collection: 'programs', key: 'Main', reason: 'duplicate-key',
      oldItems: [before.programs[0]], newItems: [after.programs[0]] }]);
    expect(diff.correspondence![0].oldItems[0]).toBe(before.programs[0]);
    expect(diff.correspondence![0].newItems[0]).toBe(after.programs[0]);
  });
});
