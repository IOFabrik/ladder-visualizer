import { describe, expect, it } from 'vitest';
import { indexExplodedPreview } from '../../src';
import { encode, ownerPath, preview } from './selected-declaration-fixtures';

describe('owner declaration collection evidence', () => {
  it.each([33, 34, 35])('keeps present empty, absent, and populated collections distinct in v%i', async revision => {
    const input = preview({
      [ownerPath('Empty')]: '<Program Name="Empty"><Tags/><Parameters/><LocalTags/></Program>',
      [ownerPath('Absent')]: '<Program Name="Absent"/>',
      [ownerPath('Mixed')]: '<Program Name="Mixed"><Tags><Tag Name="Value" DataType="DINT" TagType="Base"/></Tags><Parameters/></Program>',
      [ownerPath('AOI', 'aoi')]: '<AddOnInstructionDefinition Name="AOI"><Parameters/><LocalTags/></AddOnInstructionDefinition>',
    }, `${revision}.00`);
    const index = await indexExplodedPreview(input.source);
    expect(index.available).toBe(true);
    expect(index.programs.find(owner => owner.name === 'Empty')?.declarationCollections).toEqual(['tag', 'parameter', 'localTag']);
    expect(index.programs.find(owner => owner.name === 'Absent')?.declarationCollections).toEqual([]);
    expect(index.programs.find(owner => owner.name === 'Mixed')?.declarationCollections).toEqual(['tag', 'parameter']);
    expect(index.aois[0].declarationCollections).toEqual(['parameter', 'localTag']);
    expect(index.declarations.map(entry => entry.name)).toEqual(['Value']);
    expect(input.reads).not.toContain(ownerPath('Empty'));
  });

  it('does not claim collection absence when descriptor metadata fails or is unsupported', async () => {
    const input = preview({
      [ownerPath('Unreadable')]: '<Program Name="Unreadable"><Tags/></Program>',
      [ownerPath('Protected')]: '<Program Name="Protected"><EncodedData/></Program>',
    });
    input.source.readXmlMetadata = async path => {
      if (path === ownerPath('Unreadable')) throw new Error('metadata unavailable');
      return encode(input.files[path]);
    };
    const index = await indexExplodedPreview(input.source);
    expect(index.available).toBe(true);
    expect(index.programs.find(owner => owner.name === 'Unreadable')?.declarationCollections).toBeUndefined();
    expect(index.programs.find(owner => owner.name === 'Protected')?.declarationCollections).toBeUndefined();
  });
});
