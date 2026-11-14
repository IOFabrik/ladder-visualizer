import { describe, expect, it } from 'vitest';
import { indexExplodedPreview, loadExplodedPreviewProperties } from '../../src';
import { encode, preview, root } from './selected-declaration-fixtures';

describe('selected module configuration headers', () => {
  it('retains actual configuration attributes without treating its absent projected values as exported defaults', async () => {
    const path = `${root}/Modules/Output.xml`;
    const input = preview({ [path]: '<Module Name="Output" CatalogNumber="1756-OB16E"><Communications><ConfigTag ConfigSize="14"><Data>PRIVATE</Data></ConfigTag></Communications></Module>' });
    const source = { ...input.source, readXmlProperties: async () => encode('<Module Name="Output" CatalogNumber="1756-OB16E"><Communications><ConfigTag ConfigSize="14" FutureConfig="actual"/></Communications></Module>') };
    const index = await indexExplodedPreview(source);
    const entry = index.propertyEntries!.find(entry => entry.kind === 'module')!;
    const result = await loadExplodedPreviewProperties(source, index, entry);
    expect(result.model?.kind).toBe('module');
    expect(result.sourceElements?.find(element => element.name === 'ConfigTag')?.attributes).toEqual({ ConfigSize: '14', FutureConfig: 'actual' });
    expect(result.sourceIndexComplete).toBe(false);
    expect(result.sourcePath).toBe(path);
    expect(result.sourceElements?.some(element => element.name === 'Data')).toBe(false);
    expect(input.reads.some(file => file === path)).toBe(false);
  });
});
