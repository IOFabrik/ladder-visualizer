import { describe, expect, it } from 'vitest';
import { loadExplodedPreviewDeclaration, prepareBoundedPreviewComparison } from '../../src';
import { encode, indexed, ownerPath, preview, root } from './selected-declaration-fixtures';

// Controlled captured-preview inputs exercise admission, not new L5X syntax.
// Unsupported bodies below are intentionally outside the positive schema corpus.
const scopes = ['controllerTag', 'programTag', 'programParameter', 'programLocalTag', 'aoiParameter', 'aoiLocalTag', 'dataType'] as const;
type Scope = typeof scopes[number];
const versions = [17, 33, 34, 35, 38];

function declaration(scope: Scope, body: string) {
  const kind = scope === 'dataType' ? 'DataType' : scope.endsWith('Parameter') ? 'Parameter' : scope.endsWith('LocalTag') ? 'LocalTag' : 'Tag';
  const wrapper = kind === 'Parameter' ? 'Parameters' : kind === 'LocalTag' ? 'LocalTags' : 'Tags';
  const attributes = kind === 'DataType' ? 'Family="NoFamily" Class="User"'
    : `DataType="DINT"${kind === 'Parameter' ? ' Usage="Input"' : kind === 'Tag' ? ' TagType="Base"' : ''}`;
  const xml = `<${kind} Name="Value" ${attributes}>${body}</${kind}>`;
  const standalone = scope === 'controllerTag' || scope === 'dataType';
  const owner = scope.startsWith('aoi') ? 'AddOnInstructionDefinition' : 'Program';
  const path = standalone ? `${root}/${scope === 'dataType' ? 'DataTypes' : 'Tags'}/Value.xml`
    : ownerPath('Owner', scope.startsWith('aoi') ? 'aoi' : 'program');
  return { path, xml: standalone ? xml : `<${owner} Name="Owner"><${wrapper}>${xml}</${wrapper}></${owner}>` };
}

async function load(scope: Scope, body: string, version = 35) {
  const value = declaration(scope, body);
  const input = await indexed({ [value.path]: value.xml }, `${version}.00`);
  const selected = input.index.declarations.find(item => item.name === 'Value')!;
  expect(selected).toBeDefined();
  const result = await loadExplodedPreviewDeclaration(input.source, input.index, selected);
  return { ...input, ...value, result };
}

async function unavailable(scope: Scope, body: string, version = 35) {
  const input = await load(scope, body, version);
  expect(input.result.model).toBeUndefined();
  expect(input.result.sourcePath).toBe(input.path);
  expect(input.result.diagnostics).toContainEqual(expect.objectContaining({
    code: 'UNREADABLE_PREVIEW_DECLARATION', path: input.path,
  }));
  expect(input.files[input.path]).toBe(input.xml);
}

describe('selected declaration text evidence', () => {
  it.each(scopes)('rejects unsupported Description bodies in %s', async scope => {
    for (const body of [
      '<Description><VendorText>opaque</VendorText></Description>',
      '<Description><LocalizedDescription Lang="en-US"><VendorText>opaque</VendorText></LocalizedDescription></Description>',
    ]) await unavailable(scope, body);
  });

  it.each(scopes.filter(scope => scope !== 'dataType'))('rejects unsupported Comments bodies in %s', async scope => {
    for (const body of [
      '<Comments><VendorComment>opaque</VendorComment></Comments>',
      '<Comments><![CDATA[opaque collection]]></Comments>',
      '<Comments><Comment Operand=".PRE"><VendorText>opaque</VendorText></Comment></Comments>',
      '<Comments><Comment Operand=".PRE"><LocalizedComment Lang="de-DE"><VendorText>opaque</VendorText></LocalizedComment></Comment></Comments>',
    ]) await unavailable(scope, body);
  });

  it.each([
    '<Members>opaque collection</Members>',
    '<Members><Member Name="Field" DataType="DINT"><![CDATA[opaque member]]></Member></Members>',
    '<Members><Member Name="Field" DataType="DINT"><VendorType>opaque</VendorType></Member></Members>',
    '<Members><Member Name="Field" DataType="DINT"><Description><VendorText>opaque</VendorText></Description></Member></Members>',
  ])('rejects unsupported datatype member text: %s', async body => {
    await unavailable('dataType', body);
  });

  it.each(versions)('rejects missing or blank datatype member names in v%i', async version => {
    for (const name of ['', ' Name=""', ' Name="   "']) {
      await unavailable('dataType', `<Members><Member Name="Known" DataType="BOOL"/><Member${name} DataType="DINT"/></Members>`, version);
    }
  });

  it.each(versions)('preserves supported description and comment forms in v%i', async version => {
    for (const scope of scopes) {
      for (const body of ['', '<Description/>', '<Description><![CDATA[Known <text>]]></Description>',
        '<Description><LocalizedDescription Lang="de-DE"><Value>Bekannt</Value></LocalizedDescription></Description>']) {
        const input = await load(scope, body, version);
        expect(input.result.model).toBeDefined();
        expect(input.result.diagnostics).toEqual([]);
        if (body.includes('Known')) expect(input.result.model!.value.description).toBe('Known <text>');
        if (body.includes('Bekannt')) expect(input.result.model!.value.description).toBe('Bekannt');
      }
      if (scope === 'dataType') continue;
      for (const body of ['<Comments/>', '<Comments> \n </Comments>',
        '<Comments><Comment Operand=".PRE"><![CDATA[Known comment]]><LocalizedComment Lang="de-DE"><Value>Kommentar</Value></LocalizedComment></Comment></Comments>']) {
        const input = await load(scope, body, version);
        expect(input.result.model).toBeDefined();
        expect(input.result.diagnostics).toEqual([]);
        if (body.includes('Kommentar')) expect(input.result.model!.value).toMatchObject({
          comments: [expect.objectContaining({ operand: '.PRE', text: 'Known comment', localizedTexts: [{ language: 'de-DE', text: 'Kommentar' }] })],
        });
      }
    }
  });

  it('preserves member order, optional metadata and vendor attributes', async () => {
    const input = await load('dataType', '<Members><Member Name="First" VendorField="retained"><Description><Value>First field</Value></Description></Member><Member Name="Second" DataType="DINT" Hidden="true"/></Members>');
    expect(input.result.model).toMatchObject({ kind: 'dataType', value: { members: [
      { name: 'First', dataType: undefined, description: 'First field' },
      { name: 'Second', dataType: 'DINT', hidden: true },
    ] } });
    expect(input.files[input.path]).toContain('VendorField="retained"');
    expect(input.result.diagnostics).toEqual([]);
  });
});

describe('bounded comparison declaration text evidence', () => {
  it.each([
    ['controllerTag', '<Description>Known</Description>', '<Description><VendorText>opaque</VendorText></Description>'],
    ['controllerTag', '<Comments><Comment Operand=".PRE">Known</Comment></Comments>', '<Comments><VendorComment>opaque</VendorComment></Comments>'],
    ['dataType', '<Members><Member Name="Field" DataType="DINT"><Description>Known</Description></Member></Members>',
      '<Members><Member Name="Field" DataType="DINT"><Description><VendorText>opaque</VendorText></Description></Member></Members>'],
    ['dataType', '<Members><Member Name="Field" DataType="DINT"/></Members>', '<Members><Member DataType="DINT"/></Members>'],
  ] as const)('keeps unsupported %s text unavailable instead of reporting removal', async (scope, before, after) => {
    const previous = declaration(scope, before), current = declaration(scope, after);
    const healthyPath = `${root}/Tags/Healthy.xml`;
    const healthy = (value: number) => `<Tag Name="Healthy" TagType="Base" DataType="DINT"><Data Format="Decorated"><DataValue DataType="DINT" Value="${value}"/></Data></Tag>`;
    const oldInput = preview({ [previous.path]: previous.xml, [healthyPath]: healthy(1) });
    const newInput = preview({ [current.path]: current.xml, [healthyPath]: healthy(2) });
    const review = await prepareBoundedPreviewComparison({ identity: 'text-evidence',
      previous: { state: 'present', source: oldInput.source }, current: { state: 'present', source: newInput.source },
      files: [{ path: current.path, status: 'modified' }, { path: healthyPath, status: 'modified' }],
    });
    try {
      const subject = review.subjects.find(item => item.file.path === current.path)!;
      expect(subject.state).toBe('unavailable');
      expect(subject.itemChanges).toEqual([]);
      expect(subject.diagnostics.length).toBeGreaterThan(0);
      const detail = await review.resolve(subject.id);
      expect(detail.state).toBe('unavailable');
      expect(detail.entries.flatMap(entry => entry.changes)).toEqual([]);
      const healthySubject = review.subjects.find(item => item.file.path === healthyPath)!;
      expect(healthySubject.state).toBe('changed');
      expect((await review.resolve(healthySubject.id)).entries[0].changeKind).toBe('modified');
      expect(await newInput.source.readBytes(current.path, { offset: 0, length: encode(current.xml).length })).toEqual(encode(current.xml));
    } finally { review.dispose(); }
  });
});
