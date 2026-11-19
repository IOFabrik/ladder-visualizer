import { describe, expect, it } from 'vitest';
import { diffControllers, diffDocuments } from '../../src';
import type { AOIParameter, AOILocalTag, NormalizedAOI, NormalizedController, NormalizedTagData } from '../../src';

const controller = (aois: NormalizedAOI[] = [], description?: string): NormalizedController => ({
  name: 'C', description, programs: [], tasks: [], tags: [], dataTypes: [], aois, modules: [],
});
const parameter = (name: string, changes: Partial<AOIParameter> = {}): AOIParameter => ({
  name, tagType: 'Base', dataType: 'DINT', usage: 'Input', externalAccess: 'ReadWrite', ...changes,
});
const local = (name: string, changes: Partial<AOILocalTag> = {}): AOILocalTag => ({ name, dataType: 'DINT', externalAccess: 'ReadWrite', ...changes });
const aoi = (parameters: AOIParameter[] = [], localTags: AOILocalTag[] = []): NormalizedAOI => ({
  name: 'A', class: 'Standard', executePrescan: false, executePostscan: false, executeEnableInFalse: false, parameters, localTags, routines: [],
});
const compare = (previous: NormalizedAOI, current: NormalizedAOI) => diffControllers(controller([previous]), controller([current]));
const defaults = (value: string): NormalizedTagData[] => [
  { format: 'L5K', text: '[preserved original representation]', values: [] },
  { format: 'Decorated', values: [{ kind: 'structure', dataType: 'Pair', members: [
    { kind: 'atomic', name: 'Enabled', dataType: 'BOOL', value: '1' },
    { kind: 'array', name: 'Samples', dataType: 'LINT', dimensions: [2, 3], elements: [
      { index: [1, 2], value, forceValue: '16#0000', structures: [] },
      { index: [0, 1], structures: [{ kind: 'structure', dataType: 'Nested', members: [{ kind: 'atomic', name: 'Exact', dataType: 'LINT', value: '9007199254740997' }] }] },
    ] },
  ] }] },
];

describe('inspectable AOI declaration records', () => {
  it('retains exact parameter fields and original objects in one modified declaration record', () => {
    const oldValue = parameter('Command', { required: true, visible: true, constant: false, radix: 'Decimal', dimensions: [2, 3], description: 'Previous',
      comments: [{ operand: '.Flag', values: ['Old comment'], localizedTexts: [] }], defaultData: defaults('9007199254740993') });
    const newValue = parameter('Command', { tagType: 'Alias', dataType: 'LINT', usage: 'InOut', required: false, visible: false, constant: true, externalAccess: 'None',
      radix: 'Hex', dimensions: [3, 2], description: 'Current', comments: [{ operand: '.Flag', values: ['Current comment'], localizedTexts: [] }], defaultData: defaults('9007199254740995') });
    const previous = aoi([oldValue]), current = aoi([newValue]), before = JSON.stringify([previous, current]);
    const result = compare(previous, current), entry = result.aois[0].parameterDiffs![0];
    expect(result.aois[0].parameterDiffs).toHaveLength(1);
    expect(entry).toMatchObject({ name: 'Command', kind: 'modified' });
    expect(entry.oldParameter).toBe(oldValue);
    expect(entry.newParameter).toBe(newValue);
    expect(entry.propertyChanges).toEqual(['tagType', 'dataType', 'usage', 'radix', 'dimensions', 'required', 'visible', 'constant', 'externalAccess', 'description', 'comments', 'defaultData']
      .map(property => ({ property, oldValue: oldValue[property as keyof AOIParameter], newValue: newValue[property as keyof AOIParameter] })));
    expect(entry.propertyChanges!.find(change => change.property === 'defaultData')!.oldValue).toBe(oldValue.defaultData);
    expect(entry.propertyChanges!.find(change => change.property === 'defaultData')!.newValue).toBe(newValue.defaultData);
    expect(result.aois[0].oldAOI).toBe(previous);
    expect(result.aois[0].newAOI).toBe(current);
    expect(JSON.stringify([previous, current])).toBe(before);
  });

  it('retains recursive local defaults, member names, exact values and multidimensional indices', () => {
    const oldValue = local('State', { defaultData: defaults('9007199254740993') }), newValue = local('State', { defaultData: defaults('9007199254740995') });
    const result = compare(aoi([], [oldValue]), aoi([], [newValue])), entry = result.aois[0].localTagDiffs![0];
    expect(entry).toMatchObject({ name: 'State', kind: 'modified', propertyChanges: [{ property: 'defaultData', oldValue: oldValue.defaultData, newValue: newValue.defaultData }] });
    expect(entry.oldTag).toBe(oldValue);
    expect(entry.newTag).toBe(newValue);
    const structure = entry.newTag!.defaultData![1].values[0];
    if (structure.kind !== 'structure' || structure.members[1].kind !== 'array') throw new Error('Controlled recursive default missing');
    expect(structure.members[1]).toMatchObject({ name: 'Samples', dimensions: [2, 3], elements: [
      { index: [1, 2], value: '9007199254740995', forceValue: '16#0000' },
      { index: [0, 1], structures: [{ members: [{ name: 'Exact', value: '9007199254740997' }] }] },
    ] });
    expect(entry.propertyChanges![0].oldValue).toBe(oldValue.defaultData);
    expect(entry.propertyChanges![0].newValue).toBe(newValue.defaultData);
  });

  it('exposes named additions and removals in both declaration collections', () => {
    const oldParameter = parameter('RemovedParameter'), newParameter = parameter('AddedParameter');
    const oldLocal = local('RemovedLocal'), newLocal = local('AddedLocal');
    const change = compare(aoi([oldParameter], [oldLocal]), aoi([newParameter], [newLocal])).aois[0];
    expect(change.parameterDiffs).toEqual([{ name: 'AddedParameter', kind: 'added', newParameter }, { name: 'RemovedParameter', kind: 'removed', oldParameter }]);
    expect(change.localTagDiffs).toEqual([{ name: 'AddedLocal', kind: 'added', newTag: newLocal }, { name: 'RemovedLocal', kind: 'removed', oldTag: oldLocal }]);
    expect(change.parameterDiffs![0].newParameter).toBe(newParameter);
    expect(change.parameterDiffs![1].oldParameter).toBe(oldParameter);
    expect(change.localTagDiffs![0].newTag).toBe(newLocal);
    expect(change.localTagDiffs![1].oldTag).toBe(oldLocal);
  });

  it.each([false, true])('retains child records when the whole AOI is added or removed: reverse=%s', reverse => {
    const declaration = parameter('Command', { defaultData: defaults('9007199254740993') }), state = local('State', { dimensions: [2, 3] });
    const value = aoi([declaration], [state]);
    const result = reverse ? diffControllers(controller([value]), controller()) : diffControllers(controller(), controller([value]));
    const change = result.aois[0], kind = reverse ? 'removed' : 'added';
    expect(change).toMatchObject({ name: 'A', kind });
    expect(change.parameterDiffs).toEqual([{ name: 'Command', kind, [reverse ? 'oldParameter' : 'newParameter']: declaration }]);
    expect(change.localTagDiffs).toEqual([{ name: 'State', kind, [reverse ? 'oldTag' : 'newTag']: state }]);
    expect(reverse ? change.parameterDiffs![0].oldParameter : change.parameterDiffs![0].newParameter).toBe(declaration);
    expect(reverse ? change.localTagDiffs![0].oldTag : change.localTagDiffs![0].newTag).toBe(state);
  });

  it.each([false, true])('distinguishes absent defaults and explicitly empty representations: reverse=%s', reverse => {
    const absent = parameter('Input'), empty = parameter('Input', { defaultData: [] });
    const oldValue = reverse ? empty : absent, newValue = reverse ? absent : empty;
    const result = compare(aoi([oldValue]), aoi([newValue]));
    expect(result.aois[0].parameterDiffs).toMatchObject([{ name: 'Input', kind: 'modified', propertyChanges: [{ property: 'defaultData', oldValue: oldValue.defaultData, newValue: newValue.defaultData }] }]);
  });

  it('retains default representation order and large scalar strings independently', () => {
    const oldValue = parameter('Input', { defaultData: defaults('1'), defaultValue: '9007199254740993' });
    const newValue = parameter('Input', { defaultData: [...oldValue.defaultData!].reverse(), defaultValue: '9007199254740995' });
    const result = compare(aoi([oldValue]), aoi([newValue]));
    expect(result.aois[0].parameterDiffs![0].propertyChanges).toEqual([
      { property: 'defaultValue', oldValue: '9007199254740993', newValue: '9007199254740995' },
      { property: 'defaultData', oldValue: oldValue.defaultData, newValue: newValue.defaultData },
    ]);
  });

  it('retains a parameter reorder property without inventing declaration modifications', () => {
    const first = parameter('First'), second = parameter('Second');
    const result = compare(aoi([first, second]), aoi([second, first]));
    expect(result.aois[0].propertyChanges).toEqual([{ property: 'parameterOrder', oldValue: ['First', 'Second'], newValue: ['Second', 'First'] }]);
    expect(result.aois[0].parameterDiffs ?? []).toEqual([]);
    expect(result.aois[0].localTagDiffs ?? []).toEqual([]);
  });

  it.each(['parameters', 'localTags'] as const)('preserves missing and duplicate %s correspondence instead of guessing child records', collection => {
    const previous = collection === 'parameters' ? aoi([parameter(''), parameter('Duplicated'), parameter('Duplicated')])
      : aoi([], [local(''), local('Duplicated'), local('Duplicated')]);
    const current = collection === 'parameters' ? aoi([parameter('New'), parameter('Duplicated', { dataType: 'REAL' }), parameter('Duplicated', { dataType: 'BOOL' })])
      : aoi([], [local('New'), local('Duplicated', { dataType: 'REAL' }), local('Duplicated', { dataType: 'BOOL' })]);
    const result = compare(previous, current);
    expect(result.aois).toEqual([]);
    expect(result.correspondence).toEqual(expect.arrayContaining([
      expect.objectContaining({ collection, reason: 'missing-key', owner: { kind: 'aoi', name: 'A' } }),
      expect.objectContaining({ collection, reason: 'duplicate-key', owner: { kind: 'aoi', name: 'A' } }),
    ]));
    expect(result.correspondence!.flatMap(issue => issue.oldItems)).toContain(previous[collection][0]);
    expect(result.correspondence!.flatMap(issue => issue.newItems)).toContain(current[collection][0]);
  });

  it('keeps self and reverse comparisons record-driven and removes every public count field', () => {
    const previous = aoi([parameter('Input', { visible: false })], [local('State', { radix: 'Decimal' })]);
    const current = aoi([parameter('Input', { visible: true })], [local('State', { radix: 'Hex' })]);
    const forward = compare(previous, current), reverse = compare(current, previous);
    expect(compare(previous, previous).aois).toEqual([]);
    expect(reverse.aois[0].parameterDiffs![0].propertyChanges).toEqual([{ property: 'visible', oldValue: true, newValue: false }]);
    expect(reverse.aois[0].localTagDiffs![0].propertyChanges).toEqual([{ property: 'radix', oldValue: 'Hex', newValue: 'Decimal' }]);
    for (const result of [forward, reverse]) {
      expect(result).not.toHaveProperty('summary');
      expect(result.aois[0]).not.toHaveProperty('parameterSummary');
      expect(result.aois[0]).not.toHaveProperty('localTagSummary');
    }
    const routine = { name: 'Logic', type: 'RLL' as const, rungs: [{ number: 17, raw: 'NOP();', elements: [], instructions: [] }] };
    const routineChange = diffControllers(controller([{ ...aoi(), routines: [] }]), controller([{ ...aoi(), routines: [routine] }])).aois[0].routineDiffs![0];
    expect(routineChange).not.toHaveProperty('summary');
    expect(routineChange.newRoutine).toBe(routine);
    expect(routineChange.newRoutine!.rungs[0].number).toBe(17);
  });

  it('keeps controller-description changes discoverable without any aggregate total', () => {
    const result = diffControllers(controller([], 'Previous description'), controller([], 'Current description'));
    expect(result.controllerInfo.changes).toEqual([{ property: 'description', oldValue: 'Previous description', newValue: 'Current description' }]);
    expect(result).not.toHaveProperty('summary');
    expect(result.programs).toEqual([]);
    expect(result.aois).toEqual([]);
  });

  it('preserves source-only and unavailable evidence after removing count models', () => {
    const source = '<RSLogix5000Content TargetType="Controller" TargetName="C"><Controller Name="C"><Description>Stable</Description></Controller></RSLogix5000Content>';
    const sourceOnly = diffDocuments({ state: 'present', source }, { state: 'present', source: source + '\n' });
    expect(sourceOnly.source.status).toBe('different');
    expect(sourceOnly.typed!.controllerInfo.changes).toEqual([]);
    for (const records of [sourceOnly.typed!.programs, sourceOnly.typed!.tasks, sourceOnly.typed!.tags, sourceOnly.typed!.dataTypes, sourceOnly.typed!.aois, sourceOnly.typed!.modules]) expect(records).toEqual([]);
    expect(sourceOnly.typed).not.toHaveProperty('summary');
    const unavailable = diffDocuments({ state: 'present', source }, { state: 'unavailable', reason: 'The captured revision could not be read.' });
    expect(unavailable.source.status).toBe('unavailable');
    expect(unavailable.typed).toBeUndefined();
    expect(unavailable.coverage.typed).toBe('unavailable');
  });
});
