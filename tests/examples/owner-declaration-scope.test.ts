import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { ownerPath, preview, root } from '../parsers/selected-declaration-fixtures';

const require = createRequire(new URL('../../package.json', import.meta.url));

describe.each(['esm', 'commonjs'])('public %s owner declaration evidence', mode => {
  const packageAPI = async (): Promise<typeof import('../../src')> => mode === 'commonjs'
    ? require('ladder-visualizer')
    : import(new URL('../../dist/index.js', import.meta.url).href);

  it('rejects a complete empty collection when an inline declaration has no usable identity', async () => {
    const api = await packageAPI();
    const input = preview({
      [ownerPath('P')]: '<Program Name="P"><LocalTags><LocalTag DataType="DINT"/></LocalTags></Program>',
    });
    const index = await api.indexExplodedPreview(input.source);
    expect(index.available).toBe(true);
    expect(index.programs[0].declarationCollections).toEqual(['localTag']);
    expect(index.declarations).toEqual([]);
    expect(index.diagnostics).toContainEqual(expect.objectContaining({ code: 'UNAVAILABLE_PREVIEW_ENTITY_IDENTITY', path: ownerPath('P') }));
    expect(api.hasUnavailableOwnerDeclarations(index, index.programs[0])).toBe(true);
  });

  it('rejects a complete empty collection after a split tag header fails', async () => {
    const api = await packageAPI();
    const path = `${root}/Programs/P/Tags/Unreadable.xml`;
    const input = preview({ [ownerPath('P')]: '<Program Name="P"><Tags/></Program>',
      [path]: '<Tag Name="Unreadable" DataType="DINT"/>' });
    const readHeader = input.source.readXmlHeader!;
    input.source.readXmlHeader = async (candidate, maxBytes) => {
      if (candidate === path) throw new Error('captured header unavailable');
      return readHeader(candidate, maxBytes);
    };
    const index = await api.indexExplodedPreview(input.source);
    expect(index.available).toBe(true);
    expect(index.declarations).toEqual([]);
    expect(index.diagnostics).toContainEqual(expect.objectContaining({ code: 'INVALID_PREVIEW_METADATA', path }));
    expect(api.hasUnavailableOwnerDeclarations(index, index.programs[0])).toBe(true);
  });

  it('accepts genuine exported empty collections despite an unrelated owner failure', async () => {
    const api = await packageAPI();
    const input = preview({
      [ownerPath('Empty')]: '<Program Name="Empty"><Tags/><Parameters/><LocalTags/></Program>',
      [ownerPath('Other')]: '<Program Name="Other"><Tags><Tag DataType="DINT"/></Tags></Program>',
    });
    const index = await api.indexExplodedPreview(input.source);
    expect(index.available).toBe(true);
    const owner = index.programs.find(owner => owner.name === 'Empty')!;
    expect(owner.declarationCollections).toEqual(['tag', 'parameter', 'localTag']);
    expect(index.declarations).toEqual([]);
    expect(api.hasUnavailableOwnerDeclarations(index, owner)).toBe(false);
  });
});
