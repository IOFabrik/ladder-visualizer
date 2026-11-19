import { expectNoTypedChanges } from './expect-records';
import { describe, expect, it } from 'vitest';
import { matchByKey, type MatchResult } from '../../src/diff/matching';
import { diffControllers } from '../../src/diff/diffControllers';
import { diffDocuments } from '../../src/diff/diffDocuments';
import type { NormalizedController, NormalizedProgram, NormalizedAOI } from '../../src/types';

function conserves<T>(older: T[], newer: T[], result: MatchResult<T>) {
  const old = [...result.removed, ...result.matched.map(pair => pair.oldItem), ...result.uncertain.flatMap(group => group.oldItems)];
  const next = [...result.added, ...result.matched.map(pair => pair.newItem), ...result.uncertain.flatMap(group => group.newItems)];
  for (const [expected, actual] of [[older, old], [newer, next]]) {
    expect(actual).toHaveLength(expected.length);
    for (const item of new Set(expected)) expect(actual.filter(value => value === item)).toHaveLength(expected.filter(value => value === item).length);
  }
}
describe('missing keys leave their opposite namespace unresolved', () => {
  it.each([undefined, ''])('does not certify an unmatched named addition across a missing old key (%s)', name => {
    const unknown = { name, value: 1 }, named = { name: 'New', value: 2 };
    const older = [unknown], newer = [named];
    const result = matchByKey(older, newer, item => item.name);
    expect(result).toEqual({ added: [], removed: [], matched: [], uncertain: [
      { reason: 'missing-key', oldItems: older, newItems: newer },
    ] });
    conserves(older, newer, result);
    const reverse = matchByKey(newer, older, item => item.name);
    expect(reverse).toEqual({ added: [], removed: [], matched: [], uncertain: [
      { reason: 'missing-key', oldItems: newer, newItems: older },
    ] });
    conserves(newer, older, reverse);
  });

  it('retains established unique edits while missing keys absorb only unmatched named occurrences', () => {
    const unknownOld = { name: '', value: 1 }, unknownNew = { name: '', value: 2 };
    const gone = { name: 'Gone', value: 3 }, added = { name: 'Added', value: 4 };
    const stableOld = { name: 'Stable', value: 5 }, stableNew = { name: 'Stable', value: 6 };
    const older = [unknownOld, gone, stableOld], newer = [added, stableNew, unknownNew];
    const result = matchByKey(older, newer, item => item.name);
    expect(result).toEqual({ added: [], removed: [], matched: [{ oldItem: stableOld, newItem: stableNew }],
      uncertain: [{ reason: 'missing-key', oldItems: [unknownOld, gone], newItems: [added, unknownNew] }] });
    conserves(older, newer, result);
    const reverse = matchByKey(newer, older, item => item.name);
    expect(reverse.matched).toEqual([{ oldItem: stableNew, newItem: stableOld }]);
    expect(reverse.uncertain).toEqual([{ reason: 'missing-key', oldItems: [added, unknownNew], newItems: [unknownOld, gone] }]);
    conserves(newer, older, reverse);
    const self = matchByKey(older, older, item => item.name);
    expect(self.matched.map(pair => pair.oldItem)).toEqual([gone, stableOld]);
    expect(self.uncertain).toEqual([{ reason: 'missing-key', oldItems: [unknownOld], newItems: [unknownOld] }]);
    conserves(older, older, self);
  });

  it('does not let unknown keys on the same side erase proven additions or removals', () => {
    const unknown = { name: '', value: 1 }, named = { name: 'Known', value: 2 };
    const added = matchByKey([], [unknown, named], item => item.name);
    expect(added.added).toEqual([named]);
    expect(added.uncertain).toEqual([{ reason: 'missing-key', oldItems: [], newItems: [unknown] }]);
    conserves([], [unknown, named], added);
    const removed = matchByKey([named, unknown], [], item => item.name);
    expect(removed.removed).toEqual([named]);
    expect(removed.uncertain).toEqual([{ reason: 'missing-key', oldItems: [unknown], newItems: [] }]);
    conserves([named, unknown], [], removed);
  });

  it('preserves repeated object occurrences and existing duplicate uncertainty without double counting', () => {
    const missing = { name: '', value: 1 }, missingNew = { name: '', value: 2 };
    const duplicateOld = [{ name: 'Duplicate', value: 3 }, { name: 'Duplicate', value: 4 }];
    const duplicateNew = [{ name: 'Duplicate', value: 5 }, { name: 'Duplicate', value: 6 }];
    const named = { name: 'Named', value: 7 };
    const older = [missing, ...duplicateOld, missing], newer = [missingNew, ...duplicateNew, named];
    const result = matchByKey(older, newer, item => item.name);
    expect(result.added).toEqual([]); expect(result.removed).toEqual([]); expect(result.matched).toEqual([]);
    expect(result.uncertain).toEqual([
      { reason: 'missing-key', oldItems: [missing, missing], newItems: [missingNew, named] },
      { key: 'Duplicate', reason: 'duplicate-key', oldItems: duplicateOld, newItems: duplicateNew },
    ]);
    conserves(older, newer, result);
    conserves(newer, older, matchByKey(newer, older, item => item.name));
  });
});

const controller = (overrides: Partial<NormalizedController> = {}): NormalizedController => ({
  name: 'C', programs: [], tags: [], dataTypes: [], aois: [], modules: [], tasks: [], trends: [], quickWatchLists: [], ...overrides,
});
const program = (parameters: NormalizedProgram['parameters']): NormalizedProgram =>
  ({ name: 'Owner', parameters, routines: [], tags: [], localTags: [] });
const aoi = (parameters: NormalizedAOI['parameters']): NormalizedAOI =>
  ({ name: 'Owner', parameters, routines: [], localTags: [], class: 'Standard', executePrescan: false, executePostscan: false, executeEnableInFalse: false });

describe('typed nested namespaces retain unknown counterparts', () => {
  const unknownMember = { name: '', dataType: 'DINT', dimension: 0 }, namedMember = { name: 'New', dataType: 'REAL', dimension: 0 };
  const unknownProgramParameter: NormalizedProgram['parameters'][number] = { name: '', dataType: 'DINT', usage: 'Input', scope: 'Program', programName: 'Owner', comments: [] };
  const namedProgramParameter = { ...unknownProgramParameter, name: 'New' };
  const unknownAoiParameter: NormalizedAOI['parameters'][number] = { name: '', dataType: 'DINT', tagType: 'Base', usage: 'Input', externalAccess: 'ReadWrite' };
  const namedAoiParameter = { ...unknownAoiParameter, name: 'New' };
  const cases = [
    { collection: 'members', owner: { kind: 'dataType', name: 'Owner' }, unknown: unknownMember, named: namedMember,
      older: controller({ dataTypes: [{ name: 'Owner', class: 'User', members: [unknownMember] }] }),
      newer: controller({ dataTypes: [{ name: 'Owner', class: 'User', members: [namedMember] }] }) },
    { collection: 'parameters', owner: { kind: 'program', name: 'Owner' }, unknown: unknownProgramParameter, named: namedProgramParameter,
      older: controller({ programs: [program([unknownProgramParameter])] }), newer: controller({ programs: [program([namedProgramParameter])] }) },
    { collection: 'parameters', owner: { kind: 'aoi', name: 'Owner' }, unknown: unknownAoiParameter, named: namedAoiParameter,
      older: controller({ aois: [aoi([unknownAoiParameter])] }), newer: controller({ aois: [aoi([namedAoiParameter])] }) },
  ] as const;
  it.each(cases)('does not invent a $collection edit across an unknown $owner.kind identity', test => {
    const forward = diffControllers(test.older, test.newer), reverse = diffControllers(test.newer, test.older);
    expectNoTypedChanges(forward); expectNoTypedChanges(reverse);
    expect(forward.correspondence).toEqual([{ collection: test.collection, owner: test.owner, reason: 'missing-key', oldItems: [test.unknown], newItems: [test.named] }]);
    expect(reverse.correspondence).toEqual([{ collection: test.collection, owner: test.owner, reason: 'missing-key', oldItems: [test.named], newItems: [test.unknown] }]);
    expect(forward.correspondence![0].oldItems[0]).toBe(test.unknown); expect(forward.correspondence![0].newItems[0]).toBe(test.named);
  });

  it('keeps established member edits available beside an unknown-to-named member', () => {
    const stableOld = { name: 'Known', dataType: 'BOOL', dimension: 0 }, stableNew = { ...stableOld, dataType: 'DINT' };
    const diff = diffControllers(
      controller({ dataTypes: [{ name: 'Owner', class: 'User', members: [unknownMember, stableOld] }] }),
      controller({ dataTypes: [{ name: 'Owner', class: 'User', members: [namedMember, stableNew] }] }),
    );
    expect(diff.dataTypes[0].memberDiffs).toMatchObject([{ name: 'Known', kind: 'modified', oldMember: stableOld, newMember: stableNew }]);
    expect(diff.correspondence).toEqual([{ collection: 'members', owner: { kind: 'dataType', name: 'Owner' }, reason: 'missing-key', oldItems: [unknownMember], newItems: [namedMember] }]);
  });
});

describe('full document missing-key namespaces', () => {
  const wrap = (body: string) => '<RSLogix5000Content TargetType="Controller" TargetName="C" SoftwareRevision="35.00"><Controller Name="C">' + body + '</Controller></RSLogix5000Content>';
  it.each([
    { label: 'UDT member', older: '<DataTypes><DataType Name="Owner"><Members><Member DataType="DINT" Dimension="0"/></Members></DataType></DataTypes>',
      newer: '<DataTypes><DataType Name="Owner"><Members><Member Name="New" DataType="REAL" Dimension="0"/></Members></DataType></DataTypes>', collection: 'members' },
    { label: 'program parameter', older: '<Programs><Program Name="Owner"><Parameters><Parameter DataType="DINT" Usage="Input"/></Parameters><Tags/><Routines/></Program></Programs>',
      newer: '<Programs><Program Name="Owner"><Parameters><Parameter Name="New" DataType="DINT" Usage="Input"/></Parameters><Tags/><Routines/></Program></Programs>', collection: 'parameters' },
    { label: 'AOI parameter', older: '<AddOnInstructionDefinitions><AddOnInstructionDefinition Name="Owner"><Parameters><Parameter DataType="DINT" Usage="Input"/></Parameters><LocalTags/><Routines/></AddOnInstructionDefinition></AddOnInstructionDefinitions>',
      newer: '<AddOnInstructionDefinitions><AddOnInstructionDefinition Name="Owner"><Parameters><Parameter Name="New" DataType="DINT" Usage="Input"/></Parameters><LocalTags/><Routines/></AddOnInstructionDefinition></AddOnInstructionDefinitions>', collection: 'parameters' },
  ])('retains both $label occurrences without false additions/removals', test => {
    const older = { state: 'present' as const, source: wrap(test.older) }, newer = { state: 'present' as const, source: wrap(test.newer) };
    for (const [oldInput, newInput] of [[older, newer], [newer, older]]) {
      const diff = diffDocuments(oldInput, newInput);
      expect(diff.typed).toBeDefined(); expectNoTypedChanges(diff.typed!);
      const issue = diff.typed!.correspondence!.find(issue => issue.collection === test.collection)!;
      expect(issue.reason).toBe('missing-key'); expect(issue.oldItems).toHaveLength(1); expect(issue.newItems).toHaveLength(1);
      expect(diff.oldRevision).toMatchObject(oldInput); expect(diff.newRevision).toMatchObject(newInput);
    }
  });
});
