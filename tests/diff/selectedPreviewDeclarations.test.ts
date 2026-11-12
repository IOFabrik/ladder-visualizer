import { describe, expect, it } from 'vitest';
import { compareExplodedPreviewDeclarations, diffControllers, loadExplodedPreviewDeclaration } from '../../src';
import { element, fixture, indexed, oracle, ownerPath, root } from '../parsers/selected-declaration-fixtures';

async function load(xml: string, tag: 'Tag' | 'Parameter' | 'LocalTag' | 'DataType', name: string, owner?: { name: string; kind: 'program' | 'aoi' }) {
  const path = owner ? ownerPath(owner.name, owner.kind) : `${root}/${tag === 'DataType' ? 'DataTypes' : 'Tags'}/${name}.xml`;
  const input = await indexed({ [path]: owner ? element(xml, owner.kind === 'program' ? 'Program' : 'AddOnInstructionDefinition', owner.name) : element(xml, tag, name) });
  return loadExplodedPreviewDeclaration(input.source, input.index, input.index.declarations.find(item => item.name === name)!);
}
const loaded = <T>(result: T) => ({ kind: 'loaded' as const, result });
const absent = { kind: 'absent' as const };
const unavailable = { kind: 'unavailable' as const };

describe('selected preview declaration comparison', () => {
  it('requires at least one usable selected declaration before reporting an available comparison', () => {
    for (const [previous, current] of [[absent, absent], [absent, unavailable], [unavailable, absent]] as const) {
      const result = compareExplodedPreviewDeclarations(previous, current);
      expect(result.available).toBe(false);
      expect(result.declarationDiffs).toEqual([]);
    }
  });

  it('uses existing tag diff fields for values, decorated force values, force data, flags, descriptions and comments', async () => {
    const before = fixture('tag-values-v33');
    const after = before.replace('Constant="true"', 'Constant="false"').replace('CanForce="true"', 'CanForce="false"')
      .replace('Constant counter', 'Changed counter').replace('Preset & comment', 'Changed comment')
      .replace('Value="10" ForceValue="11"', 'Value="12" ForceValue="13"').replace('CDATA[11]', 'CDATA[13]');
    const previous = await load(before, 'Tag', 'ConstantCounter');
    const current = await load(after, 'Tag', 'ConstantCounter');
    const result = compareExplodedPreviewDeclarations(loaded(previous), loaded(current));
    expect(result.available).toBe(true);
    expect(result.declarationDiffs).toEqual([{ kind: 'tag', diff: diffControllers(oracle(before), oracle(after)).tags[0] }]);
    expect(result.declarationDiffs[0].diff.propertyChanges?.map(change => change.property)).toEqual(expect.arrayContaining(['value', 'data', 'forceData', 'constant', 'canForce', 'description', 'comments']));
    expect(result.previous.result).toBe(previous);
    expect(result.current.result).toBe(current);
  });

  it('retains the existing program parameter definition/default comparison', async () => {
    const before = fixture('program-parameters-v33');
    const after = before.replace('Required="Yes"', 'Required="No"').replace('Requested process setpoint', 'New setpoint').replace('Value="12.5"', 'Value="25"');
    const owner = { kind: 'program' as const, name: 'ProgramParamsV33' };
    const result = compareExplodedPreviewDeclarations(loaded(await load(before, 'Parameter', 'Setpoint', owner)), loaded(await load(after, 'Parameter', 'Setpoint', owner)));
    expect(result.available).toBe(true);
    expect(result.declarationDiffs).toEqual([{ kind: 'programParameter', diff: diffControllers(oracle(before), oracle(after)).programs[0].parameterDiffs![0] }]);
    expect(result.declarationDiffs[0].diff.propertyChanges?.map(change => change.property)).toEqual(['required', 'description', 'defaultData']);
  });

  it('retains the existing program local default data/value, identifiers, descriptions and comments', async () => {
    const before = fixture('program-local-tags-v33');
    const after = before.replace('18446744073709551615', '18446744073709551614').replace('Initial value', 'Changed value')
      .replace('Hidden local', 'Changed local').replace('CDATA[7]', 'CDATA[8]').replace('Value="7"', 'Value="8"');
    const owner = { kind: 'program' as const, name: 'ProgramLocals' };
    const result = compareExplodedPreviewDeclarations(loaded(await load(before, 'LocalTag', 'Hidden', owner)), loaded(await load(after, 'LocalTag', 'Hidden', owner)));
    expect(result.declarationDiffs).toEqual([{ kind: 'programLocalTag', diff: diffControllers(oracle(before), oracle(after)).programs[0].localTagDiffs![0] }]);
    expect(result.declarationDiffs[0].diff.propertyChanges?.map(change => change.property)).toEqual(expect.arrayContaining(['uid', 'description', 'comments', 'defaultData', 'defaultValue']));
  });

  it('reuses every existing AOI parameter property, including defaults and ordered data', async () => {
    const before = fixture('aoi-interface-metadata-v33');
    const oldParameter = element(before, 'Parameter', 'RefA');
    const replacement = '<Parameter Name="RefA" TagType="Alias" DataType="REAL" Usage="Input" Radix="Float" Dimensions="2" Required="false" Visible="false" Constant="false" ExternalAccess="None"><Description>New parameter</Description><Comments><Comment Operand=".0">New comment</Comment></Comments><DefaultData Format="Decorated"><DataValue DataType="REAL" Value="2"/></DefaultData></Parameter>';
    const after = before.replace(oldParameter, replacement);
    const owner = { kind: 'aoi' as const, name: 'InterfaceMetadata' };
    const result = compareExplodedPreviewDeclarations(loaded(await load(before, 'Parameter', 'RefA', owner)), loaded(await load(after, 'Parameter', 'RefA', owner)));
    expect(result.available).toBe(true);
    expect(result.declarationDiffs).toHaveLength(1);
    expect(result.declarationDiffs[0]).toMatchObject({ kind: 'aoiParameter', diff: { name: 'RefA', kind: 'modified' } });
    expect(result.declarationDiffs[0].diff.propertyChanges?.map(change => change.property)).toEqual([
      'tagType', 'dataType', 'usage', 'radix', 'dimensions', 'required', 'visible', 'constant', 'externalAccess', 'description', 'comments', 'defaultValue', 'defaultData',
    ]);
    expect(diffControllers(oracle(before), oracle(after)).aois[0].parameterSummary).toEqual({ added: 0, removed: 0, modified: 1 });
  });

  it('reuses every existing AOI local property and recursive default data', async () => {
    const before = fixture('aoi-interface-metadata-v35');
    const replacement = '<LocalTag Name="Flags" DataType="REAL" Radix="Float" Dimensions="2" ExternalAccess="Read Only"><Description>New local</Description><Comments><Comment Operand=".0">Changed</Comment></Comments><DefaultData Format="Decorated"><DataValue DataType="REAL" Value="2"/></DefaultData></LocalTag>';
    const after = before.replace(element(before, 'LocalTag', 'Flags'), replacement);
    const owner = { kind: 'aoi' as const, name: 'InterfaceMetadata' };
    const result = compareExplodedPreviewDeclarations(loaded(await load(before, 'LocalTag', 'Flags', owner)), loaded(await load(after, 'LocalTag', 'Flags', owner)));
    expect(result.declarationDiffs[0]).toMatchObject({ kind: 'aoiLocalTag', diff: { name: 'Flags', kind: 'modified' } });
    expect(result.declarationDiffs[0].diff.propertyChanges?.map(change => change.property)).toEqual([
      'dataType', 'radix', 'dimensions', 'externalAccess', 'description', 'comments', 'defaultValue', 'defaultData',
    ]);
    expect(diffControllers(oracle(before), oracle(after)).aois[0].localTagSummary).toEqual({ added: 0, removed: 0, modified: 1 });
  });

  it('compares v17 AOI structured defaults without inventing a scalar shortcut', async () => {
    const before = fixture('aoi-defaults-v17');
    const after = before.replace('Name="EnableIn" DataType="BOOL" Value="1"', 'Name="EnableIn" DataType="BOOL" Value="0"');
    const owner = { kind: 'aoi' as const, name: 'SampleDefaults' };
    const result = compareExplodedPreviewDeclarations(loaded(await load(before, 'LocalTag', 'DEDT_01', owner)), loaded(await load(after, 'LocalTag', 'DEDT_01', owner)));
    expect(result.available).toBe(true);
    expect(result.declarationDiffs[0].diff.propertyChanges?.map(change => change.property)).toEqual(['defaultData']);
  });

  it('reuses existing data type header and member changes', async () => {
    const before = fixture('datatype-v35');
    const after = before.replace('Family="NoFamily"', 'Family="StringFamily"').replace('Name="Enabled" DataType="BOOL"', 'Name="Enabled" DataType="DINT"').replace('Hidden="false"', 'Hidden="true"');
    const result = compareExplodedPreviewDeclarations(loaded(await load(before, 'DataType', 'FixtureType')), loaded(await load(after, 'DataType', 'FixtureType')));
    expect(result.declarationDiffs).toEqual([{ kind: 'dataType', diff: diffControllers(oracle(before), oracle(after)).dataTypes[0] }]);
    expect(result.declarationDiffs[0]).toMatchObject({ diff: { propertyChanges: [{ property: 'family' }], memberDiffs: [{ name: 'Enabled', kind: 'modified', propertyChanges: [{ property: 'dataType' }, { property: 'hidden' }] }] } });
  });

  it('distinguishes selected zero supported changes from unavailable content and retains original owners', async () => {
    const before = fixture('tag-values-v33');
    const after = before.replace('Name="ConstantCounter"', 'Name="ConstantCounter" VendorField="new"');
    const previous = await load(before, 'Tag', 'ConstantCounter');
    const current = await load(after, 'Tag', 'ConstantCounter');
    const unchanged = compareExplodedPreviewDeclarations(loaded(previous), loaded(current));
    expect(unchanged.available).toBe(true);
    expect(unchanged.declarationDiffs).toEqual([]);
    expect(unchanged.coverage).toEqual({ previous: 'available', current: 'available' });
    expect(unchanged.previous.result.sourcePath).toBe(`${root}/Tags/ConstantCounter.xml`);
    const unusable = compareExplodedPreviewDeclarations(loaded({ ...previous, model: undefined }), loaded(current));
    expect(unusable.available).toBe(false);
    expect(unusable.declarationDiffs).toEqual([]);
    expect(unusable.coverage.previous).toBe('unavailable');
  });

  it('never derives additions or removals from unavailable sides', async () => {
    const result = await load(fixture('tag-values-v33'), 'Tag', 'ConstantCounter');
    for (const [previous, current] of [[unavailable, loaded(result)], [loaded(result), unavailable], [absent, unavailable]] as const) {
      const compared = compareExplodedPreviewDeclarations(previous, current);
      expect(compared.available).toBe(false);
      expect(compared.declarationDiffs).toEqual([]);
    }
    expect(compareExplodedPreviewDeclarations(absent, absent).available).toBe(false);
  });

  it('supports explicit selected additions/removals and existing name matching without rename inference', async () => {
    const xml = fixture('tag-values-v33');
    const current = loaded(await load(xml, 'Tag', 'ConstantCounter'));
    const added = compareExplodedPreviewDeclarations(absent, current);
    expect(added.available).toBe(true);
    expect(added.declarationDiffs).toMatchObject([{ kind: 'tag', diff: { name: 'ConstantCounter', kind: 'added' } }]);
    expect(compareExplodedPreviewDeclarations(current, absent).declarationDiffs).toMatchObject([{ diff: { kind: 'removed' } }]);
    const renamed = xml.replaceAll('ConstantCounter', 'NewName');
    const compared = compareExplodedPreviewDeclarations(current, loaded(await load(renamed, 'Tag', 'NewName')));
    expect(compared.declarationDiffs.map(change => [change.diff.name, change.diff.kind])).toEqual([['NewName', 'added'], ['ConstantCounter', 'removed']]);
  });

  it('refuses to pair same-named declarations from different owner names or declaration families', async () => {
    const tag = element(fixture('tag-values-v33'), 'Tag', 'ConstantCounter');
    const input = await indexed({ [ownerPath('P')]: `<Program Name="P"><Tags>${tag}</Tags></Program>`, [ownerPath('Q')]: `<Program Name="Q"><Tags>${tag}</Tags></Program>` });
    const previous = await loadExplodedPreviewDeclaration(input.source, input.index, input.index.declarations.find(item => item.ownerPath === ownerPath('P'))!);
    const current = await loadExplodedPreviewDeclaration(input.source, input.index, input.index.declarations.find(item => item.ownerPath === ownerPath('Q'))!);
    const result = compareExplodedPreviewDeclarations(loaded(previous), loaded(current));
    expect(result.available).toBe(false);
    expect(result.declarationDiffs).toEqual([]);
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'INCOMPARABLE_PREVIEW_DECLARATIONS' }));
    const other = await load(fixture('datatype-v33'), 'DataType', 'FixtureTypeV33');
    expect(compareExplodedPreviewDeclarations(loaded(previous), loaded(other)).available).toBe(false);
  });

  it('retains usable partial notices independently on each side', async () => {
    const result = await load(fixture('tag-unsupported-v33'), 'Tag', 'UnsupportedTag');
    const previous = loaded(result);
    const current = loaded({ ...result, diagnostics: [{ code: 'CURRENT_NOTICE', path: result.sourcePath!, message: 'Current side partial.' }] });
    const compared = compareExplodedPreviewDeclarations(previous, current);
    expect(compared.available).toBe(true);
    expect(compared.previous).toBe(previous);
    expect(compared.current).toBe(current);
    expect(compared.diagnostics).toEqual([...result.diagnostics, ...current.result.diagnostics]);
  });
});
