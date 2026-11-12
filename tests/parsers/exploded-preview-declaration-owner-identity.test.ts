import { describe, expect, it } from 'vitest';
import { compareExplodedPreviewDeclarations, loadExplodedPreviewDeclaration } from '../../src';
import { indexed, ownerPath, root } from './selected-declaration-fixtures';

const value = '<DataValue DataType="DINT" Value="42"/>';
const tag = `<Tag Name="Value" DataType="DINT"><Data Format="Decorated">${value}</Data></Tag>`;

describe('selected declaration owner identity evidence', () => {
  it.each(['controller tag', 'program parameter'] as const)('does not classify an omitted anonymous %s as a supported addition', async family => {
    const parameter = (name: string) => `<Parameter${name} DataType="DINT" Usage="Input"><DefaultData Format="Decorated">${value}</DefaultData></Parameter>`;
    const previous = family === 'controller tag'
      ? await indexed({ [`${root}/Tags/Other.xml`]: tag.replace(' Name="Value"', '') })
      : await indexed({ [ownerPath('P')]: `<Program Name="P"><Parameters>${parameter('')}</Parameters></Program>` });
    const current = family === 'controller tag'
      ? await indexed({ [`${root}/Tags/Value.xml`]: tag })
      : await indexed({ [ownerPath('P')]: `<Program Name="P"><Parameters>${parameter(' Name="Value"')}</Parameters></Program>` });
    const selected = current.index.declarations.find(item => item.name === 'Value')!;
    const owners = previous.index.programs.filter(owner => owner.name === 'P');
    const hasOriginal = previous.source.entries.some(entry => entry.path === selected.sourcePath);
    const describedOriginal = selected.inline || previous.index.declarations.some(entry => entry.sourcePath === selected.sourcePath);
    const admittedAbsent = previous.index.diagnostics.length === 0 && (selected.scope === 'controller' || owners.length === 1)
      && (!hasOriginal || describedOriginal);
    const loaded = await loadExplodedPreviewDeclaration(current.source, current.index, selected);
    expect(loaded.model).toBeDefined();
    const result = compareExplodedPreviewDeclarations({ kind: admittedAbsent ? 'absent' : 'unavailable' }, { kind: 'loaded', result: loaded });
    expect(result.available).toBe(false);
    expect(result.declarationDiffs).toEqual([]);
    expect(previous.index.diagnostics).toContainEqual(expect.objectContaining({ code: 'UNAVAILABLE_PREVIEW_ENTITY_IDENTITY' }));
    expect(previous.reads).toEqual([]);
    expect(previous.projections).toEqual([]);
  });

  it.each(['', ' Name=""', ' Name="   "', ' xmlns="urn:other" Name="P"'])(
    'does not load detached program tag values under owner metadata %s', async attributes => {
      const path = `${root}/Programs/P/Tags/Value.xml`;
      const input = await indexed({ [ownerPath('P')]: `<Program${attributes}><Tags/></Program>`, [path]: tag });
      const declaration = input.index.declarations.find(item => item.sourcePath === path)!;
      const result = await loadExplodedPreviewDeclaration(input.source, input.index, declaration);
      expect(result.model).toBeUndefined();
      expect(result.ownerName).toBeUndefined();
      expect(result.sourcePath).toBe(path);
      expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'UNAVAILABLE_PREVIEW_OWNER_IDENTITY', path: ownerPath('P') }));
      expect(input.reads).toEqual([]);
      expect(input.projections).toEqual([]);
    },
  );

  it.each([
    ['program', 'Tag', 'Tags'], ['program', 'Parameter', 'Parameters'], ['program', 'LocalTag', 'LocalTags'],
    ['aoi', 'Parameter', 'Parameters'], ['aoi', 'LocalTag', 'LocalTags'],
  ] as const)('does not request a shared %s owner projection for an unnamed %s', async (kind, element, wrapper) => {
    const owner = kind === 'program' ? 'Program' : 'AddOnInstructionDefinition';
    const data = element === 'Tag' ? 'Data' : 'DefaultData';
    const path = ownerPath('P', kind);
    const selected = `<${element} Name="Value" DataType="DINT" Usage="Input"><${data} Format="Decorated">${value}</${data}></${element}>`;
    const input = await indexed({ [path]: `<${owner}><${wrapper}>${selected}</${wrapper}></${owner}>` });
    const result = await loadExplodedPreviewDeclaration(input.source, input.index, input.index.declarations.find(item => item.name === 'Value')!);
    expect(result.model).toBeUndefined();
    expect(result.ownerName).toBeUndefined();
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'UNAVAILABLE_PREVIEW_OWNER_IDENTITY', path }));
    expect(input.reads).toEqual([]);
    expect(input.projections).toEqual([]);
  });

  it('does not assign detached tags to duplicate declared logical owners', async () => {
    const first = `${root}/Programs/P/Tags/Value.xml`, second = `${root}/Programs/Q/Tags/Value.xml`;
    const input = await indexed({
      [ownerPath('P')]: '<Program Name="P"><Tags/></Program>', [first]: tag,
      [ownerPath('Q')]: '<Program Name="P"><Tags/></Program>', [second]: tag,
    });
    for (const declaration of input.index.declarations.filter(item => item.scope === 'program')) {
      const result = await loadExplodedPreviewDeclaration(input.source, input.index, declaration);
      expect(result.model).toBeUndefined();
      expect(result.ownerName).toBeUndefined();
      expect(result.sourcePath).toBe(declaration.sourcePath);
      expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'UNAVAILABLE_PREVIEW_OWNER_IDENTITY', path: declaration.ownerPath }));
    }
    expect(input.reads).toEqual([]);
    expect(input.projections).toEqual([]);
  });

  it('retains a known program scope despite an unrelated unavailable AOI name', async () => {
    const path = `${root}/Programs/P/Tags/Value.xml`;
    const input = await indexed({
      [ownerPath('P')]: '<Program Name="LogicalName"><Tags/></Program>', [path]: tag,
      [ownerPath('P', 'aoi')]: '<AddOnInstructionDefinition><Parameters/></AddOnInstructionDefinition>',
    });
    const declaration = input.index.declarations.find(item => item.sourcePath === path)!;
    const result = await loadExplodedPreviewDeclaration(input.source, input.index, declaration);
    expect(result.model).toMatchObject({ kind: 'tag', value: { name: 'Value', value: 42, scope: 'Program', programName: 'LogicalName' } });
    expect(result.ownerName).toBe('LogicalName');
    expect(result.diagnostics).toEqual([]);
    expect(input.reads).toEqual([path]);
  });

  it('retains controller tags when an unrelated owner name is unavailable', async () => {
    const path = `${root}/Tags/Value.xml`;
    const input = await indexed({ [path]: tag, [ownerPath('P')]: '<Program><Tags/></Program>' });
    const result = await loadExplodedPreviewDeclaration(input.source, input.index, input.index.declarations.find(item => item.sourcePath === path)!);
    expect(result.model).toMatchObject({ kind: 'tag', value: { name: 'Value', value: 42, scope: 'Controller' } });
    expect(result.ownerName).toBeUndefined();
    expect(input.reads).toEqual([path]);
  });
});
