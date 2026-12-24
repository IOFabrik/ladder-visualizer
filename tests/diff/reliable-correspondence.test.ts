import { expectNoTypedChanges } from './expect-records';
import { describe, expect, it } from 'vitest';
import { matchByKey, type MatchResult } from '../../src/diff/matching';
import { diffControllers } from '../../src/diff/diffControllers';
import { diffDocuments } from '../../src/diff/diffDocuments';
import type {
  NormalizedController, NormalizedProgram, NormalizedRoutine, NormalizedTag,
  NormalizedTask, NormalizedDataType, NormalizedDataTypeMember, NormalizedAOI,
  NormalizedModule, NormalizedProgramParameter, NormalizedProgramLocalTag,
  AOIParameter, AOILocalTag,
} from '../../src/types';

function retainsOccurrences<T>(oldItems: T[], newItems: T[], result: MatchResult<T>) {
  const oldRetained = [...result.removed, ...result.matched.map(pair => pair.oldItem),
    ...result.uncertain.flatMap(group => group.oldItems)];
  const newRetained = [...result.added, ...result.matched.map(pair => pair.newItem),
    ...result.uncertain.flatMap(group => group.newItems)];
  for (const [input, retained] of [[oldItems, oldRetained], [newItems, newRetained]]) {
    expect(retained).toHaveLength(input.length);
    for (const item of new Set(input)) {
      expect(retained.filter(value => value === item)).toHaveLength(input.filter(value => value === item).length);
    }
  }
}

describe('reliable named correspondence', () => {
  it('pairs edits only when their original key is unique on both sides', () => {
    const oldItems = [{ name: 'Stable', value: 1 }, { name: 'Removed', value: 2 }];
    const newItems = [{ name: 'Added', value: 3 }, { name: 'Stable', value: 4 }];
    const result = matchByKey(oldItems, newItems, item => item.name);
    expect(result).toEqual({ added: [newItems[0]], removed: [oldItems[1]],
      matched: [{ oldItem: oldItems[0], newItem: newItems[1] }], uncertain: [] });
    retainsOccurrences(oldItems, newItems, result);
  });

  it('uses unique unchanged source signatures in a reordered duplicate-name group', () => {
    const oldItems = [{ name: 'Same', value: 1 }, { name: 'Same', value: 2 }];
    const newItems = [structuredClone(oldItems[1]), structuredClone(oldItems[0])];
    const result = matchByKey(oldItems, newItems, item => item.name);
    expect(result).toEqual({ added: [], removed: [], uncertain: [], matched: [
      { oldItem: oldItems[1], newItem: newItems[0] }, { oldItem: oldItems[0], newItem: newItems[1] },
    ] });
    retainsOccurrences(oldItems, newItems, result);
  });

  it('retains edited and reordered duplicates without guessing counterparts or changes', () => {
    const oldItems = [{ name: 'Same', value: 1 }, { name: 'Same', value: 2 }];
    const newItems = [{ name: 'Same', value: 4 }, { name: 'Same', value: 3 }];
    const result = matchByKey(oldItems, newItems, item => item.name);
    expect(result).toEqual({ added: [], removed: [], matched: [], uncertain: [
      { key: 'Same', reason: 'duplicate-key', oldItems, newItems },
    ] });
    retainsOccurrences(oldItems, newItems, result);
    const reverse = matchByKey(newItems, oldItems, item => item.name);
    expect(reverse).toEqual({ added: [], removed: [], matched: [], uncertain: [
      { key: 'Same', reason: 'duplicate-key', oldItems: newItems, newItems: oldItems },
    ] });
    retainsOccurrences(newItems, oldItems, reverse);
  });

  it('does not pair one edited residual after an unchanged duplicate anchor', () => {
    const oldItems = [{ name: 'Same', value: 1 }, { name: 'Same', value: 2 }];
    const newItems = [{ name: 'Same', value: 3 }, structuredClone(oldItems[0])];
    const result = matchByKey(oldItems, newItems, item => item.name);
    expect(result).toEqual({ added: [], removed: [],
      matched: [{ oldItem: oldItems[0], newItem: newItems[1] }],
      uncertain: [{ key: 'Same', reason: 'duplicate-key', oldItems: [oldItems[1]], newItems: [newItems[0]] }] });
    retainsOccurrences(oldItems, newItems, result);
  });

  it.each([[2, 1], [1, 2], [2, 2]])('does not assign indistinguishable repeated signatures by position (%s/%s)', (oldCount, newCount) => {
    const repeated = { name: 'Same', value: 1 };
    const oldItems = Array.from({ length: oldCount }, () => repeated);
    const newItems = Array.from({ length: newCount }, () => repeated);
    const result = matchByKey(oldItems, newItems, item => item.name);
    expect(result).toEqual({ added: [], removed: [], matched: [], uncertain: [
      { key: 'Same', reason: 'duplicate-key', oldItems, newItems },
    ] });
    retainsOccurrences(oldItems, newItems, result);
  });

  it('retains definite one-sided residuals after unique unchanged signatures', () => {
    const oldItems = [{ name: 'Same', value: 1 }, { name: 'Same', value: 2 }];
    const newItems = [structuredClone(oldItems[0])];
    const result = matchByKey(oldItems, newItems, item => item.name);
    expect(result).toEqual({ added: [], removed: [oldItems[1]], uncertain: [],
      matched: [{ oldItem: oldItems[0], newItem: newItems[0] }] });
    const reverse = matchByKey(newItems, oldItems, item => item.name);
    expect(reverse.added).toEqual([oldItems[1]]);
    expect(reverse.removed).toEqual([]);
    expect(reverse.uncertain).toEqual([]);
    retainsOccurrences(oldItems, newItems, result);
    retainsOccurrences(newItems, oldItems, reverse);
  });

  it.each([undefined, ''])('never treats a missing identity as a counterpart or proof of addition/removal (%s)', name => {
    const oldItems = [{ name, value: 1 }], newItems = [{ name, value: 1 }];
    for (const [older, newer] of [[oldItems, newItems], [oldItems, []], [[], newItems]]) {
      const result = matchByKey(older, newer, item => item.name);
      expect(result).toEqual({ added: [], removed: [], matched: [],
        uncertain: [{ reason: 'missing-key', oldItems: older, newItems: newer }] });
      retainsOccurrences(older, newer, result);
    }
  });

  it('preserves literal case and surrounding whitespace in established identities', () => {
    const oldItems = [{ name: 'Name', value: 1 }, { name: 'name', value: 2 }, { name: ' Name ', value: 3 }];
    const newItems = oldItems.map(item => ({ ...item, value: item.value + 10 })).reverse();
    const result = matchByKey(oldItems, newItems, item => item.name);
    expect(result.uncertain).toEqual([]);
    expect(result.matched.map(pair => pair.oldItem)).toEqual([...oldItems].reverse());
    retainsOccurrences(oldItems, newItems, result);
  });

  it('makes self comparison stable for duplicate names with distinct source signatures', () => {
    const items = [{ name: 'Same', value: 1 }, { name: 'Same', value: 2 }, { name: 'Unique', value: 3 }];
    const result = matchByKey(items, structuredClone(items), item => item.name);
    expect(result.uncertain).toEqual([]);
    expect(result.added).toEqual([]);
    expect(result.removed).toEqual([]);
    expect(result.matched.map(pair => pair.oldItem)).toEqual(items);
    retainsOccurrences(items, items, matchByKey(items, items, item => item.name));
  });
});

const controller = (overrides: Partial<NormalizedController> = {}): NormalizedController => ({
  name: 'Controller', programs: [], tags: [], dataTypes: [], aois: [], modules: [], tasks: [], trends: [], quickWatchLists: [], ...overrides,
});
const program = (name: string, overrides: Partial<NormalizedProgram> = {}): NormalizedProgram =>
  ({ name, routines: [], tags: [], parameters: [], localTags: [], ...overrides });
const routine = (value: number): NormalizedRoutine => ({ name: 'Same', description: String(value), type: 'RLL', rungs: [] });
const tag = (value: number): NormalizedTag => ({
  name: 'Same', tagType: 'Base', dataType: 'DINT', scope: 'Controller', value,
  dimensions: [], comments: [], forceData: [], data: [],
});
const aoi = (name: string, overrides: Partial<NormalizedAOI> = {}): NormalizedAOI => ({
  name, class: 'Standard', executePrescan: false, executePostscan: false, executeEnableInFalse: false,
  parameters: [], localTags: [], routines: [], ...overrides,
});
const dataType = (name: string, members: NormalizedDataTypeMember[] = []): NormalizedDataType =>
  ({ name, class: 'User', members });
const parameter = (value: number): NormalizedProgramParameter => ({
  name: 'Same', dataType: 'DINT', usage: 'Input', scope: 'Program', programName: 'Owner', comments: [], description: String(value),
});
const localTag = (value: number): NormalizedProgramLocalTag => ({
  name: 'Same', dataType: 'DINT', scope: 'Program', programName: 'Owner', comments: [], defaultValue: value,
});
const aoiParameter = (value: number): AOIParameter => ({
  name: 'Same', tagType: 'Base', dataType: 'DINT', usage: 'Input', externalAccess: 'ReadWrite', defaultValue: value,
});
const aoiLocal = (value: number): AOILocalTag => ({ name: 'Same', dataType: 'DINT', externalAccess: 'ReadWrite', defaultValue: value });
const module = (value: number): NormalizedModule => ({
  id: value, name: 'Same', inhibited: false, majorFault: false, safetyEnabled: false, ports: [], connections: [],
});
function consumerCase<T>(collection: string, make: (value: number) => T,
  withItems: (items: T[]) => Partial<NormalizedController>, owner?: { kind: 'program' | 'aoi' | 'dataType'; name: string }) {
  const oldItems = [make(1), make(2)], newItems = [make(4), make(3)];
  return { label: [owner?.kind, collection].filter(Boolean).join('/'), collection, owner, oldItems, newItems,
    oldController: controller(withItems(oldItems)), newController: controller(withItems(newItems)) };
}
const consumers = [
  consumerCase('tasks', value => ({ name: 'Same', type: 'Periodic', rate: value, scheduledProgramNames: [] } as NormalizedTask), tasks => ({ tasks })),
  consumerCase('programs', value => program('Same', { description: String(value) }), programs => ({ programs })),
  consumerCase('tags', tag, tags => ({ tags })),
  consumerCase('dataTypes', value => ({ ...dataType('Same'), description: String(value) }), dataTypes => ({ dataTypes })),
  consumerCase('aois', value => aoi('Same', { description: String(value) }), aois => ({ aois })),
  consumerCase('modules', module, modules => ({ modules })),
  consumerCase('parameters', parameter, parameters => ({ programs: [program('Owner', { parameters })] }), { kind: 'program', name: 'Owner' }),
  consumerCase('routines', routine, routines => ({ programs: [program('Owner', { routines })] }), { kind: 'program', name: 'Owner' }),
  consumerCase('tags', tag, tags => ({ programs: [program('Owner', { tags })] }), { kind: 'program', name: 'Owner' }),
  consumerCase('localTags', localTag, localTags => ({ programs: [program('Owner', { localTags })] }), { kind: 'program', name: 'Owner' }),
  consumerCase('members', value => ({ name: 'Same', dataType: 'DINT', dimension: value }), members => ({ dataTypes: [dataType('Owner', members)] }), { kind: 'dataType', name: 'Owner' }),
  consumerCase('parameters', aoiParameter, parameters => ({ aois: [aoi('Owner', { parameters })] }), { kind: 'aoi', name: 'Owner' }),
  consumerCase('localTags', aoiLocal, localTags => ({ aois: [aoi('Owner', { localTags })] }), { kind: 'aoi', name: 'Owner' }),
  consumerCase('routines', routine, routines => ({ aois: [aoi('Owner', { routines })] }), { kind: 'aoi', name: 'Owner' }),
];

describe('direct controller diff retains correspondence uncertainty', () => {
  it.each(consumers)('retains every occurrence for $label without invented additions, removals, or modifications', test => {
    const diff = diffControllers(test.oldController, test.newController);
    expectNoTypedChanges(diff);
    expect(diff.correspondence).toEqual([{ collection: test.collection,
      ...(test.owner ? { owner: test.owner } : {}), key: 'Same', reason: 'duplicate-key',
      oldItems: test.oldItems, newItems: test.newItems }]);
    for (const [index, item] of test.oldItems.entries()) expect(diff.correspondence![0].oldItems[index]).toBe(item);
    for (const [index, item] of test.newItems.entries()) expect(diff.correspondence![0].newItems[index]).toBe(item);
    const reverse = diffControllers(test.newController, test.oldController);
    expectNoTypedChanges(reverse);
    expect(reverse.correspondence).toEqual([{ collection: test.collection,
      ...(test.owner ? { owner: test.owner } : {}), key: 'Same', reason: 'duplicate-key',
      oldItems: test.newItems, newItems: test.oldItems }]);
  });

  it('retains missing module names as uncertain instead of guessing generated numeric identities', () => {
    const older = { ...module(0), name: '', description: 'old' }, newer = { ...module(0), name: '', description: 'new' };
    const diff = diffControllers(controller({ modules: [older] }), controller({ modules: [newer] }));
    expectNoTypedChanges(diff);
    expect(diff.correspondence).toEqual([{ collection: 'modules', reason: 'missing-key', oldItems: [older], newItems: [newer] }]);
  });

  it('keeps established changes beside uncertain names', () => {
    const oldItems = [tag(1), tag(2), { ...tag(10), name: 'Unique' }];
    const newItems = [tag(4), tag(3), { ...tag(20), name: 'Unique' }];
    const diff = diffControllers(controller({ tags: oldItems }), controller({ tags: newItems }));
    expect(diff.tags).toHaveLength(1);
    expect(diff.tags[0].oldTag).toBe(oldItems[2]);
    expect(diff.tags[0].newTag).toBe(newItems[2]);

    expect(diff.correspondence![0].oldItems).toEqual(oldItems.slice(0, 2));
    expect(diff.correspondence![0].newItems).toEqual(newItems.slice(0, 2));
  });

  it('keeps same-named routines within their established program and AOI owners', () => {
    const oldA = routine(1), oldB = routine(2), newA = routine(2), newB = routine(1);
    const diff = diffControllers(
      controller({ programs: [program('A', { routines: [oldA] })], aois: [aoi('B', { routines: [oldB] })] }),
      controller({ programs: [program('A', { routines: [newA] })], aois: [aoi('B', { routines: [newB] })] }),
    );
    expect(diff.correspondence).toBeUndefined();
    expect(diff.programs[0].routineDiffs[0].oldRoutine).toBe(oldA);
    expect(diff.programs[0].routineDiffs[0].newRoutine).toBe(newA);
    expect(diff.aois[0].routineDiffs![0].oldRoutine).toBe(oldB);
    expect(diff.aois[0].routineDiffs![0].newRoutine).toBe(newB);
  });
});

describe('ordered declarations with established identities', () => {
  it('reports memberOrder for reordered UDT members without inventing member edits', () => {
    const members = [{ name: 'Zulu', dataType: 'DINT', dimension: 0 }, { name: 'Alpha', dataType: 'BOOL', dimension: 0 }];
    const older = controller({ dataTypes: [dataType('Ordered', members)] });
    const newer = controller({ dataTypes: [dataType('Ordered', [...members].reverse())] });
    const diff = diffControllers(older, newer);
    expect(diff.correspondence).toBeUndefined();
    expect(diff.dataTypes).toHaveLength(1);
    expect(diff.dataTypes[0].memberDiffs).toEqual([]);
    expect(diff.dataTypes[0].propertyChanges).toEqual([{ property: 'memberOrder', oldValue: ['Zulu', 'Alpha'], newValue: ['Alpha', 'Zulu'] }]);
    expect(diffControllers(newer, older).dataTypes[0].propertyChanges).toEqual([{ property: 'memberOrder', oldValue: ['Alpha', 'Zulu'], newValue: ['Zulu', 'Alpha'] }]);
    expect(diffControllers(older, older).dataTypes).toEqual([]);
  });

  it('reports parameterOrder for reordered AOI parameters without inventing parameter edits', () => {
    const parameters = [{ ...aoiParameter(1), name: 'Zulu' }, { ...aoiParameter(2), name: 'Alpha' }];
    const older = controller({ aois: [aoi('Ordered', { parameters })] });
    const newer = controller({ aois: [aoi('Ordered', { parameters: [...parameters].reverse() })] });
    const diff = diffControllers(older, newer);
    expect(diff.correspondence).toBeUndefined();
    expect(diff.aois).toHaveLength(1);
    expect(diff.aois[0].parameterDiffs).toEqual([]);
    expect(diff.aois[0].propertyChanges).toEqual([{ property: 'parameterOrder', oldValue: ['Zulu', 'Alpha'], newValue: ['Alpha', 'Zulu'] }]);
    expect(diffControllers(newer, older).aois[0].propertyChanges).toEqual([{ property: 'parameterOrder', oldValue: ['Alpha', 'Zulu'], newValue: ['Zulu', 'Alpha'] }]);
    expect(diffControllers(older, older).aois).toEqual([]);
  });

  it('reports a reorder of the remaining names beside an added or removed one', () => {
    const member = (name: string) => ({ name, dataType: 'DINT', dimension: 0 });
    const parameter = (name: string) => ({ ...aoiParameter(1), name });
    const orders = (before: string[], after: string[]) => {
      const diff = diffControllers(
        controller({ dataTypes: [dataType('Ordered', before.map(member))], aois: [aoi('Ordered', { parameters: before.map(parameter) })] }),
        controller({ dataTypes: [dataType('Ordered', after.map(member))], aois: [aoi('Ordered', { parameters: after.map(parameter) })] }),
      );
      expect(diff.dataTypes[0].memberDiffs).toHaveLength(1);
      expect(diff.aois[0].parameterDiffs).toHaveLength(1);
      return [...diff.dataTypes[0].propertyChanges ?? [], ...diff.aois[0].propertyChanges ?? []];
    };
    for (const [before, after] of [[['A', 'B', 'C'], ['B', 'A', 'C', 'D']], [['A', 'B', 'C'], ['C', 'B']]]) {
      expect(orders(before, after)).toEqual(['memberOrder', 'parameterOrder'].map(property => ({ property, oldValue: before, newValue: after })));
    }
    // Inserting or deleting between unchanged neighbours moves nothing.
    expect(orders(['A', 'B'], ['A', 'N', 'B'])).toEqual([]);
    expect(orders(['A', 'N', 'B'], ['A', 'B'])).toEqual([]);
  });

  it('does not infer AOI order from case-variant duplicate parameter identities', () => {
    const parameters = [{ ...aoiParameter(1), name: 'Command' }, { ...aoiParameter(2), name: 'command' }];
    const older = controller({ aois: [aoi('Ordered', { parameters })] });
    const newer = controller({ aois: [aoi('Ordered', { parameters: [...parameters].reverse() })] });
    const diff = diffControllers(older, newer);
    expect(diff.aois.flatMap(item => item.propertyChanges ?? []).map(change => change.property)).not.toContain('parameterOrder');
    expect(diff.aois.flatMap(item => item.parameterDiffs ?? [])).toEqual([]);
  });

  it('does not infer UDT order from case-variant duplicate member identities', () => {
    const members = [{ name: 'Command', dataType: 'DINT', dimension: 0 }, { name: 'command', dataType: 'BOOL', dimension: 0 }];
    const older = controller({ dataTypes: [dataType('Ordered', members)] });
    const newer = controller({ dataTypes: [dataType('Ordered', [...members].reverse())] });
    const diff = diffControllers(older, newer);
    expect(diff.dataTypes.flatMap(item => item.propertyChanges ?? []).map(change => change.property)).not.toContain('memberOrder');
    expect(diff.dataTypes.flatMap(item => item.memberDiffs)).toEqual([]);
  });

  it('keeps case-only spelling edits distinct from declaration reorder', () => {
    const parameters = [{ ...aoiParameter(1), name: 'Zulu' }, { ...aoiParameter(2), name: 'Alpha' }];
    const newer = parameters.map(parameter => ({ ...parameter, name: parameter.name.toLowerCase() }));
    const diff = diffControllers(controller({ aois: [aoi('Ordered', { parameters })] }),
      controller({ aois: [aoi('Ordered', { parameters: newer })] }));
    expect(diff.aois.flatMap(item => item.propertyChanges ?? []).map(change => change.property)).not.toContain('parameterOrder');
  });

  it('does not present missing-name permutations as established declaration order', () => {
    const parameters = [{ ...aoiParameter(1), name: '' }, { ...aoiParameter(2), name: 'Known' }];
    const diff = diffControllers(controller({ aois: [aoi('Ordered', { parameters })] }),
      controller({ aois: [aoi('Ordered', { parameters: [...parameters].reverse() })] }));
    expect(diff.correspondence).toEqual([{ collection: 'parameters', owner: { kind: 'aoi', name: 'Ordered' },
      reason: 'missing-key', oldItems: [parameters[0]], newItems: [parameters[0]] }]);
    expect(diff.aois).toEqual([]);
    expectNoTypedChanges(diff);
  });

  it('keeps membership edits distinct from declaration reorder', () => {
    const oldMembers = [{ name: 'Old', dataType: 'DINT', dimension: 0 }];
    const newMembers = [{ name: 'New', dataType: 'DINT', dimension: 0 }];
    const diff = diffControllers(controller({ dataTypes: [dataType('Ordered', oldMembers)] }),
      controller({ dataTypes: [dataType('Ordered', newMembers)] }));
    expect(diff.dataTypes[0].propertyChanges).toBeUndefined();
    expect(diff.dataTypes[0].memberDiffs.map(member => member.kind)).toEqual(['added', 'removed']);
  });
});

describe('module source signatures', () => {
  it('does not use generated module positions to distinguish identical duplicate sources', () => {
    const oldItems = [module(0), module(1)], newItems = [module(0), module(1)];
    const result = matchByKey(oldItems, newItems, item => item.name);
    expect(result).toEqual({ added: [], removed: [], matched: [], uncertain: [
      { key: 'Same', reason: 'duplicate-key', oldItems, newItems },
    ] });
    retainsOccurrences(oldItems, newItems, result);
  });

  it('reserves actual module source signatures across regenerated indexes and categories', () => {
    const oldItems: NormalizedModule[] = [{ ...module(0), catalogNumber: 'A', parentId: 7, category: 'Processor' },
      { ...module(1), catalogNumber: 'B', parentId: 8, category: 'DigitalInput' }];
    const newItems: NormalizedModule[] = [{ ...module(0), catalogNumber: 'B', parentId: 9, category: 'Unknown' },
      { ...module(1), catalogNumber: 'A', parentId: 10, category: 'Unknown' }];
    const result = matchByKey(oldItems, newItems, item => item.name);
    expect(result.uncertain).toEqual([]);
    expect(result.matched).toEqual([{ oldItem: oldItems[1], newItem: newItems[0] },
      { oldItem: oldItems[0], newItem: newItems[1] }]);
    retainsOccurrences(oldItems, newItems, result);
  });
});

function parentChildCase<T extends { name: string }>(
  parentKind: 'program' | 'aoi' | 'dataType', collection: string, make: (value: number) => T,
  withChildren: (items: T[]) => Partial<NormalizedController>,
) {
  const known = { ...make(1), name: 'Known' }, unknown = { ...make(2), name: '' };
  const populated = controller(withChildren([known, unknown]));
  const parent = parentKind === 'program' ? populated.programs[0] : parentKind === 'aoi' ? populated.aois[0] : populated.dataTypes[0];
  return { label: parentKind + '/' + collection, parentKind, collection, known, unknown, populated, parent };
}
const newParentCases = [
  parentChildCase('program', 'tags', tag, tags => ({ programs: [program('Owner', { tags })] })),
  parentChildCase('program', 'routines', routine, routines => ({ programs: [program('Owner', { routines })] })),
  parentChildCase('program', 'parameters', parameter, parameters => ({ programs: [program('Owner', { parameters })] })),
  parentChildCase('program', 'localTags', localTag, localTags => ({ programs: [program('Owner', { localTags })] })),
  parentChildCase('aoi', 'routines', routine, routines => ({ aois: [aoi('Owner', { routines })] })),
  parentChildCase('aoi', 'parameters', aoiParameter, parameters => ({ aois: [aoi('Owner', { parameters })] })),
  parentChildCase('aoi', 'localTags', aoiLocal, localTags => ({ aois: [aoi('Owner', { localTags })] })),
  parentChildCase('dataType', 'members', value => ({ name: 'Same', dataType: 'DINT', dimension: value }),
    members => ({ dataTypes: [dataType('Owner', members)] })),
];

describe('uncertain children under added and removed parents', () => {
  it.each(newParentCases.flatMap(test => (['added', 'removed'] as const).map(kind => ({ ...test, kind }))))
    ('retains unnamed $label children for a parent $kind without inventing child changes', test => {
      const diff = test.kind === 'added' ? diffControllers(controller(), test.populated) : diffControllers(test.populated, controller());
      const issue = { collection: test.collection, owner: { kind: test.parentKind, name: 'Owner' }, reason: 'missing-key',
        oldItems: test.kind === 'removed' ? [test.unknown] : [], newItems: test.kind === 'added' ? [test.unknown] : [] };
      expect(diff.correspondence).toEqual([issue]);
      const retained = test.kind === 'added' ? diff.correspondence![0].newItems : diff.correspondence![0].oldItems;
      expect(retained[0]).toBe(test.unknown);
      if (test.parentKind === 'program') {
        const entry = diff.programs[0];
        expect(test.kind === 'added' ? entry.newProgram : entry.oldProgram).toBe(test.parent);
        const children = test.collection === 'routines' ? entry.routineDiffs : test.collection === 'tags' ? entry.tagDiffs
          : test.collection === 'parameters' ? entry.parameterDiffs! : entry.localTagDiffs!;
        expect(children.map(child => ({ name: child.name, kind: child.kind }))).toEqual([{ name: 'Known', kind: test.kind }]);
      } else if (test.parentKind === 'aoi') {
        const entry = diff.aois[0];
        expect(test.kind === 'added' ? entry.newAOI : entry.oldAOI).toBe(test.parent);
        if (test.collection === 'routines') {
          expect(entry.routineDiffs!.map(child => ({ name: child.name, kind: child.kind }))).toEqual([{ name: 'Known', kind: test.kind }]);
        } else {
          const snapshot = test.kind === 'added' ? entry.newAOI! : entry.oldAOI!;
          const declarations = test.collection === 'parameters' ? snapshot.parameters : snapshot.localTags;
          expect(declarations.find(child => child.name === 'Known')).toBe(test.known);
          expect(declarations.find(child => child.name === '')).toBe(test.unknown);
          expect(test.collection === 'parameters' ? entry.parameterDiffs : entry.localTagDiffs).toMatchObject([{ name: 'Known', kind: test.kind }]);
        }
      } else {
        const entry = diff.dataTypes[0];
        expect(test.kind === 'added' ? entry.newDataType : entry.oldDataType).toBe(test.parent);
        expect(entry.memberDiffs.map(child => ({ name: child.name, kind: child.kind }))).toEqual([{ name: 'Known', kind: test.kind }]);
      }
    });

  it.each(['added', 'removed'] as const)('preserves the same uncertainty through public document comparison for a program %s', kind => {
    const wrap = (programs: string) => '<RSLogix5000Content TargetType="Controller" TargetName="C" SoftwareRevision="34.01"><Controller Name="C"><Tags/><Programs>' + programs + '</Programs></Controller></RSLogix5000Content>';
    const empty = { state: 'present' as const, source: wrap('') };
    const present = { state: 'present' as const, source: wrap('<Program Name="Owner"><Tags><Tag Name="Known" DataType="DINT"/><Tag DataType="DINT"/></Tags><Routines/></Program>') };
    const result = kind === 'added' ? diffDocuments(empty, present) : diffDocuments(present, empty);
    expect(result.typed).toBeDefined();
    expect(result.typed!.programs[0].tagDiffs.map(tag => ({ name: tag.name, kind: tag.kind }))).toEqual([{ name: 'Known', kind }]);
    expect(result.typed!.correspondence).toMatchObject([{ collection: 'tags', owner: { kind: 'program', name: 'Owner' },
      reason: 'missing-key', oldItems: kind === 'removed' ? [{ dataType: 'DINT' }] : [], newItems: kind === 'added' ? [{ dataType: 'DINT' }] : [] }]);
  });
});
