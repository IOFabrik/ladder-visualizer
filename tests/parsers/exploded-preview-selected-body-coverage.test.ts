import { describe, expect, it } from 'vitest';
import { compareExplodedPreviewDeclarations, loadExplodedPreviewDeclaration } from '../../src';
import { indexed, ownerPath, root } from './selected-declaration-fixtures';

const scopes = ['controllerTag', 'programTag', 'programParameter', 'programLocalTag', 'aoiParameter', 'aoiLocalTag', 'dataType'] as const;
type Scope = typeof scopes[number];
async function selected(scope: Scope, body: string, version = 35) {
  const kind = scope === 'dataType' ? 'DataType' : scope.endsWith('Parameter') ? 'Parameter' : scope.endsWith('LocalTag') ? 'LocalTag' : 'Tag';
  const wrapper = kind === 'Parameter' ? 'Parameters' : kind === 'LocalTag' ? 'LocalTags' : 'Tags';
  const attributes = kind === 'DataType' ? 'Family="NoFamily" Class="User"' : `DataType="DINT"${kind === 'Parameter' ? ' Usage="Input"' : kind === 'Tag' ? ' TagType="Base"' : ''}`;
  const declaration = `<${kind} Name="Value" ${attributes}>${body}</${kind}>`;
  const owner = scope.startsWith('aoi') ? 'AddOnInstructionDefinition' : 'Program';
  const standalone = scope === 'controllerTag' || scope === 'dataType';
  const path = standalone ? `${root}/${scope === 'dataType' ? 'DataTypes' : 'Tags'}/Value.xml` : ownerPath('Owner', scope.startsWith('aoi') ? 'aoi' : 'program');
  const source = standalone ? declaration : `<${owner} Name="Owner"><${wrapper}>${declaration}</${wrapper}></${owner}>`;
  const input = await indexed({ [path]: source }, `${version}.00`);
  const entry = input.index.declarations.find(item => item.name === 'Value')!;
  expect(entry).toBeDefined();
  const result = await loadExplodedPreviewDeclaration(input.source, input.index, entry);
  return { ...input, path, source, result, standalone };
}

async function unavailable(scope: Scope, body: string, version = 35) {
  const healthyBody = scope === 'dataType' ? '<Members><Member Name="Field" DataType="DINT"/></Members>'
    : '<Comments><Comment Operand=".PRE"><![CDATA[Known comment]]></Comment></Comments>';
  const previous = await selected(scope, healthyBody, version);
  const current = await selected(scope, body, version);
  expect(previous.result.model).toBeDefined();
  expect(current.result.model).toBeUndefined();
  expect(current.result.sourcePath).toBe(current.path);
  expect(current.result.diagnostics.length).toBeGreaterThan(0);
  expect(current.files[current.path]).toBe(current.source);
  expect(current.reads).toEqual(current.standalone ? [current.path] : []);
  expect(current.projections).toHaveLength(current.standalone ? 0 : 1);
  const comparison = compareExplodedPreviewDeclarations({ kind: 'loaded', result: previous.result }, { kind: 'loaded', result: current.result });
  expect(comparison.available).toBe(false);
  expect(comparison.coverage).toEqual({ previous: 'available', current: 'unavailable' });
  expect(comparison.declarationDiffs).toEqual([]);
}

describe('selected declaration body admission', () => {
  it.each([17, 33, 34, 35])('does not match members without logical names in v%i', async version => {
    await unavailable('dataType', '<Members><Member DataType="DINT"/></Members>', version);
    await unavailable('dataType', '<Members><Member Name=" " DataType="DINT"/></Members>', version);
  });

  it.each([
    '<Members>opaque member collection</Members>',
    '<Members><![CDATA[opaque member collection]]></Members>',
    '<Members><Member>opaque member</Member></Members>',
    '<Members><Member Name="Field" DataType="DINT"><![CDATA[opaque member]]></Member></Members>',
    '<Members><Member Name="Field"><VendorType>opaque member type</VendorType></Member></Members>',
    '<Members><Member Name="Field" DataType="DINT"><Description><VendorText>opaque description</VendorText></Description></Member></Members>',
  ])('keeps unsupported member content unavailable: %s', async body => {
    await unavailable('dataType', body);
  });

  it.each(scopes.filter(scope => scope !== 'dataType'))('keeps unsupported comments unavailable in %s', async scope => {
    for (const body of [
      '<Comments><VendorComment Operand=".PRE">opaque comment</VendorComment></Comments>',
      '<Comments><![CDATA[opaque comment collection]]></Comments>',
      '<Comments><Comment Operand=".PRE"><VendorText>opaque comment</VendorText></Comment></Comments>',
      '<Comments><Comment Operand=".PRE"><LocalizedComment Lang="en-US"><VendorText>opaque localized comment</VendorText></LocalizedComment></Comment></Comments>',
    ]) await unavailable(scope, body);
  });

  it.each(scopes)('keeps unsupported descriptions unavailable in %s', async scope => {
    await unavailable(scope, '<Description><VendorText>opaque description</VendorText></Description>');
    await unavailable(scope, '<Description><LocalizedDescription Lang="en-US"><VendorText>opaque description</VendorText></LocalizedDescription></Description>');
  });

  it.each(scopes.filter(scope => scope !== 'dataType'))('retains supported empty, direct and localized comments in %s', async scope => {
    for (const body of ['', '<Comments/>', '<Comments> \n </Comments>', '<Comments><Comment Operand=".PRE" Unused="true"><![CDATA[Direct text]]><Value>Second text</Value><LocalizedComment Lang="de-DE"><Value>Lokaler Text</Value></LocalizedComment></Comment></Comments>']) {
      const input = await selected(scope, body);
      expect(input.result.model).toBeDefined();
      expect(input.result.diagnostics).toEqual([]);
      if (body.includes('Lokaler Text')) expect(JSON.stringify(input.result.model)).toContain('Lokaler Text');
    }
  });

  it('retains valid member order, optional metadata and unmodeled attributes', async () => {
    const body = '<Description><LocalizedDescription Lang="en-US"><Value>Selected type</Value></LocalizedDescription></Description><Members><Member Name="First" VendorField="preserved"><Description><Value>First field</Value></Description></Member><Member Name="Second" DataType="DINT" Hidden="true"/></Members>';
    const input = await selected('dataType', body);
    expect(input.result.model).toMatchObject({ kind: 'dataType', value: { description: 'Selected type', members: [
      { name: 'First', dataType: undefined, description: 'First field' }, { name: 'Second', dataType: 'DINT', hidden: true },
    ] } });
    expect(input.result.diagnostics).toEqual([]);
    expect(input.files[input.path]).toContain('VendorField="preserved"');
    for (const members of ['', '<Members/>', '<Members> \n </Members>']) {
      const empty = await selected('dataType', members);
      expect(empty.result.model).toMatchObject({ kind: 'dataType', value: { members: [] } });
      expect(empty.result.diagnostics).toEqual([]);
    }
  });
});
