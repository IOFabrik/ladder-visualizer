import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { diffControllers, diffDocuments } from '../../src';
import type {
  NormalizedController, NormalizedProgram, NormalizedProgramParameter, NormalizedTask,
} from '../../src';
import { parseController } from '../parse-controller';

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
  });

  it('matches parameters only within their owning program', () => {
    const before = [program({ parameters: [parameter('Value')] }), program({ name: 'Other' })];
    const after = [program(), program({ name: 'Other', parameters: [parameter('Value', { programName: 'Other' })] })];
    const diff = diffControllers(controller(before), controller(after));
    expect(diff.programs.map((item) => [item.name, item.parameterDiffs?.[0].kind]))
      .toEqual([['Main', 'removed'], ['Other', 'added']]);
  });

  it('retains every changed field and revision in one parameter record', () => {
    const before = parameter('Value', { defaultData: [{ format: 'L5K', text: '7', values: [] }] });
    const after = parameter('Value', { dataType: 'REAL', required: false,
      defaultData: [{ format: 'L5K', text: '9', values: [] }] });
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
  });

  it.each([
    ['uid', '1', '2'], ['parentUid', '1', '2'], ['dataTypeUid', '1', '2'],
    ['tagType', 'Base', 'Alias'], ['dataType', 'DINT', 'BOOL'], ['usage', 'Input', 'Output'],
    ['dimensions', [2, 3], [3, 2]], ['radix', 'Decimal', 'Hex'],
    ['required', true, false], ['visible', false, true], ['constant', false, true],
    ['externalAccess', 'ReadWrite', 'None'], ['verified', true, false],
    ['description', 'Before', 'After'], ['defaultValue', 7, 9],
    ['comments', [], [{ text: 'Changed', values: ['Changed'], localizedTexts: [] }]],
  ])('compares parameter %s', (property, oldValue, newValue) => {
    const before = parameter('Value', { [property]: oldValue });
    const after = parameter('Value', { [property]: newValue });
    const diff = diffControllers(controller([program({ parameters: [before] })]),
      controller([program({ parameters: [after] })]));
    expect(diff.programs[0].parameterDiffs?.[0].propertyChanges).toEqual([
      { property, oldValue, newValue },
    ]);
  });

  it('reserves unique unchanged declarations and retains edited duplicates as uncertain', () => {
    const first = parameter('Value', { dataType: 'DINT' });
    const second = parameter('Value', { dataType: 'BOOL' });
    const changed = parameter('Value', { dataType: 'REAL' });
    const original = controller([program({ parameters: [first, second] })]);
    expect(diffControllers(original, controller([program({ parameters: [second, first] })])).programs).toEqual([]);
    const diff = diffControllers(original, controller([program({ parameters: [changed, first] })]));
    expect(diff.programs).toEqual([]);
    expect(diff.correspondence).toEqual([{ collection: 'parameters', owner: { kind: 'program', name: 'Main' },
      key: 'Value', reason: 'duplicate-key', oldItems: [second], newItems: [changed] }]);
    expect(diffControllers(original, controller([program({ parameters: [first] })])).programs[0].parameterDiffs)
      .toEqual([{ name: 'Value', kind: 'removed', oldParameter: second }]);
    expect(diffControllers(controller([program({ parameters: [first] })]), original).programs[0].parameterDiffs)
      .toEqual([{ name: 'Value', kind: 'added', newParameter: second }]);
  });

  it('includes parameter details and program snapshots when a program is added or removed', () => {
    const value = program({ parameters: [parameter('Value')] });
    const added = diffControllers(controller([]), controller([value]));
    const removed = diffControllers(controller([value]), controller([]));
    expect(added.programs[0]).toMatchObject({ newProgram: value,
      parameterDiffs: [{ kind: 'added', newParameter: value.parameters[0] }] });
    expect(removed.programs[0]).toMatchObject({ oldProgram: value,
      parameterDiffs: [{ kind: 'removed', oldParameter: value.parameters[0] }] });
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
  });

  it('compares structured defaults without treating object-key order as a change', () => {
    const before = parameter('Value', { defaultData: [{ format: 'Decorated', values: [{
      kind: 'structure', dataType: 'Pair', members: [
        { kind: 'atomic', name: 'A', dataType: 'DINT', value: '7' },
      ],
    }] }] });
    const after = parameter('Value', { defaultData: [{ values: [{
      members: [{ value: '7', dataType: 'DINT', name: 'A', kind: 'atomic' }],
      dataType: 'Pair', kind: 'structure',
    }], format: 'Decorated' }] });
    expect(diffControllers(controller([program({ parameters: [before] })]),
      controller([program({ parameters: [after] })])).programs).toEqual([]);
    after.defaultData![0].values[0] = { kind: 'structure', dataType: 'Pair', members: [
      { kind: 'atomic', name: 'A', dataType: 'DINT', value: '8' },
    ] };
    const changed = diffControllers(controller([program({ parameters: [before] })]),
      controller([program({ parameters: [after] })]));

    expect(changed.programs[0].parameterDiffs?.[0].propertyChanges).toEqual([
      { property: 'defaultData', oldValue: before.defaultData, newValue: after.defaultData },
    ]);
  });

  it.each(['33', '34', '35'])('compares v%s schema-probe parameter defaults through the public parser', (version) => {
    // These probes test existing normalization, not Studio export provenance.
    const source = readFileSync(new URL(`../fixtures/l5x/program-parameters-v${version}.L5X`, import.meta.url), 'utf8');
    const result = parseController(source);
    expect(result.data).toBeDefined();
    const value = result.data!.programs[0].parameters[0];
    const renamed = structuredClone(result.data!);
    renamed.programs[0].parameters[0].name += 'Renamed';
    const renameDiff = diffControllers(result.data!, renamed);
    expect(renameDiff.programs[0].parameterDiffs).toEqual([
      { name: value.name + 'Renamed', kind: 'added', newParameter: renamed.programs[0].parameters[0] },
      { name: value.name, kind: 'removed', oldParameter: value },
    ]);
    const changed = structuredClone(result.data!);
    changed.programs[0].parameters[0].defaultData = [{ format: 'L5K', text: '99', values: [] }];
    const diff = diffControllers(result.data!, changed);
    expect(diff.programs[0].parameterDiffs?.[0]).toMatchObject({ oldParameter: value,
      propertyChanges: [expect.objectContaining({ property: 'defaultData' })] });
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

    expect(diff.tasks).toHaveLength(2);
  });

  it.each([
    ['no task context', []],
    ['contradictory context', [task('Other', ['Main'])]],
    ['duplicate scheduled references', [task('A', ['Main', 'Main'])]],
    ['case-variant scheduled references', [task('A', ['Main', 'main'])]],
    ['duplicate task names', [task('A', ['Main']), task('A', [])]],
    ['case-variant task names', [task('A', ['Main']), task('a', [])]],
  ])('compares the declaration locally with %s', (_case, oldTasks) => {
    const before = controller([program({ executingTaskName: 'A' })], oldTasks);
    const after = controller([program({ executingTaskName: 'B' })], [task('B', ['Main'])]);
    const diff = diffControllers(before, after);
    expect(diff.programs[0].propertyChanges).toEqual([
      { property: 'executingTaskName', oldValue: 'A', newValue: 'B' },
    ]);
  });

  it.each([
    ['schedule', [task('A', ['main'])]],
    ['task', [task('a', ['Main'])]],
  ])('lets a %s own the assignment when its name has another letter case', (_kind, oldTasks) => {
    const before = controller([program({ executingTaskName: 'A' })], oldTasks);
    const after = controller([program({ executingTaskName: 'B' })], [task('B', ['Main'])]);
    expect(diffControllers(before, after).programs).toEqual([]);
  });

  it.each(['previous', 'current'] as const)('does not choose between two %s programs whose names differ only in case', side => {
    const before = controller([program({ executingTaskName: 'A' }), ...(side === 'previous' ? [program({ name: 'main' })] : [])], [task('A', ['Main'])]);
    const after = controller([program({ executingTaskName: 'B' }), ...(side === 'current' ? [program({ name: 'main' })] : [])], [task('B', ['Main'])]);
    const diff = diffControllers(before, after);
    expect(diff.programs).toEqual([]);
    expect(diff.correspondence).toEqual([{ collection: 'programs', key: 'Main', reason: 'duplicate-key', oldItems: before.programs, newItems: after.programs }]);
  });

  it.each(['previous', 'current'] as const)('retains exported assignment and schedule values with case-variant %s references in L5X', side => {
    const document = (assignment: string, namesA: string[], namesB: string[]) => {
      const exportedTask = (name: string, names: string[]) => `<Task Name="${name}" Type="CONTINUOUS"><ScheduledPrograms>${names.map(name => `<ScheduledProgram Name="${name}"/>`).join('')}</ScheduledPrograms></Task>`;
      return `<RSLogix5000Content SoftwareRevision="34.01" TargetName="C" TargetType="Controller"><Controller Name="C"><Programs><Program Name="P" ExecutingTaskName="${assignment}"><Tags/><Routines/></Program></Programs><Tasks>${exportedTask('A', namesA)}${exportedTask('B', namesB)}</Tasks></Controller></RSLogix5000Content>`;
    };
    const oldNames = side === 'previous' ? ['P', 'p'] : ['P'];
    const newNames = side === 'current' ? ['P', 'p'] : ['P'];
    const beforeSource = document('A', oldNames, []), afterSource = document('B', [], newNames);
    const before = parseController(beforeSource), after = parseController(afterSource);
    expect(before.success).toBe(true);
    expect(after.success).toBe(true);
    expect(before.data?.programs[0].executingTaskName).toBe('A');
    expect(after.data?.programs[0].executingTaskName).toBe('B');
    expect(before.data?.tasks.map(item => item.scheduledProgramNames)).toEqual([oldNames, []]);
    expect(after.data?.tasks.map(item => item.scheduledProgramNames)).toEqual([[], newNames]);
    const normalized = diffControllers(before.data!, after.data!);
    const result = diffDocuments({ state: 'present', source: beforeSource }, { state: 'present', source: afterSource });
    expect(result.coverage.typed).toBe('available');
    expect(result.oldRevision).toMatchObject({ state: 'present', source: beforeSource, parseResult: { success: true } });
    expect(result.newRevision).toMatchObject({ state: 'present', source: afterSource, parseResult: { success: true } });
    expect(result.typed?.programs).toEqual(normalized.programs);
    expect(result.typed?.programs).toMatchObject([{ name: 'P', kind: 'modified',
      oldProgram: { name: 'P', executingTaskName: 'A' }, newProgram: { name: 'P', executingTaskName: 'B' },
      propertyChanges: [{ property: 'executingTaskName', oldValue: 'A', newValue: 'B' }],
    }]);
    expect(result.typed?.tasks.map(item => ({ name: item.name, changes: item.propertyChanges }))).toEqual([
      { name: 'A', changes: [{ property: 'scheduledProgramNames', oldValue: oldNames, newValue: [] }] },
      { name: 'B', changes: [{ property: 'scheduledProgramNames', oldValue: [], newValue: newNames }] },
    ]);
  });

  describe.each(['normalized', 'L5X'] as const)('%s comparison with incomplete assignment identities', comparison => {
    const cases = (['scheduled name', 'additional scheduled name', 'program name', 'task name'] as const).flatMap(kind =>
      (['previous', 'current'] as const).flatMap(side => [
        { kind, side, label: 'missing', attribute: '', rawName: undefined },
        { kind, side, label: 'empty', attribute: ' Name=""', rawName: '' },
      ]));
    it.each(cases)('retains the declaration with a $label $side $kind', ({ kind, side, attribute, rawName }) => {
      const scheduled = '<ScheduledProgram Name="P"/>';
      const invalidReference = `<ScheduledProgram${attribute}/>`;
      const invalidSchedule = kind === 'scheduled name' ? invalidReference
        : kind === 'additional scheduled name' ? scheduled + invalidReference : scheduled;
      const document = (assignment: string, malformed: boolean) => {
        const schedule = malformed ? invalidSchedule : scheduled;
        const extraProgram = malformed && kind === 'program name' ? `<Program${attribute}><Tags/><Routines/></Program>` : '';
        const extraTask = malformed && kind === 'task name' ? `<Task${attribute} Type="CONTINUOUS"><ScheduledPrograms/></Task>` : '';
        return `<RSLogix5000Content SoftwareRevision="34.01" TargetName="C" TargetType="Controller"><Controller Name="C"><Programs><Program Name="P" ExecutingTaskName="${assignment}"><Tags/><Routines/></Program>${extraProgram}</Programs><Tasks><Task Name="A" Type="CONTINUOUS"><ScheduledPrograms>${assignment === 'A' ? schedule : ''}</ScheduledPrograms></Task><Task Name="B" Type="CONTINUOUS"><ScheduledPrograms>${assignment === 'B' ? schedule : ''}</ScheduledPrograms></Task>${extraTask}</Tasks></Controller></RSLogix5000Content>`;
      };
      const previous = document('A', side === 'previous'), current = document('B', side === 'current');
      const before = parseController(previous), after = parseController(current);
      expect(before.success).toBe(true);
      expect(after.success).toBe(true);
      const snapshots = structuredClone([before.data, after.data]);
      for (const [revision, parsed, assignment] of [['previous', before, 'A'], ['current', after, 'B']] as const) {
        const malformed = revision === side;
        const names = malformed && kind === 'scheduled name' ? [rawName]
          : malformed && kind === 'additional scheduled name' ? ['P', rawName] : ['P'];
        expect(parsed.data?.programs.map(item => item.name)).toEqual(malformed && kind === 'program name' ? ['P', ''] : ['P']);
        expect(parsed.data?.programs[0].executingTaskName).toBe(assignment);
        expect(parsed.data?.tasks.map(item => ({ name: item.name, scheduledProgramNames: item.scheduledProgramNames }))).toEqual([
          { name: 'A', scheduledProgramNames: revision === 'previous' ? names : [] },
          { name: 'B', scheduledProgramNames: revision === 'current' ? names : [] },
          ...(malformed && kind === 'task name' ? [{ name: rawName, scheduledProgramNames: [] }] : []),
        ]);
      }
      const result = comparison === 'normalized' ? diffControllers(before.data!, after.data!) : (() => {
        const compared = diffDocuments({ state: 'present', source: previous }, { state: 'present', source: current });
        expect(compared.coverage.typed).toBe('available');
        expect(compared.oldRevision).toMatchObject({ state: 'present', source: previous, parseResult: { success: true } });
        expect(compared.newRevision).toMatchObject({ state: 'present', source: current, parseResult: { success: true } });
        return compared.typed!;
      })();
      expect(result.programs.find(item => item.name === 'P')).toMatchObject({ kind: 'modified',
        oldProgram: { name: 'P', executingTaskName: 'A' }, newProgram: { name: 'P', executingTaskName: 'B' },
        propertyChanges: [{ property: 'executingTaskName', oldValue: 'A', newValue: 'B' }],
      });
      expect([before.data, after.data]).toEqual(snapshots);
    });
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
