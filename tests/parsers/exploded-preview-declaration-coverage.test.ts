import { describe, expect, it } from 'vitest';
import { loadExplodedPreviewDeclaration } from '../../src';
import { indexed, ownerPath, root } from './selected-declaration-fixtures';

describe('selected declaration inventory coverage', () => {
  for (const [kind, ownerElement] of [['program', 'Program'], ['aoi', 'AddOnInstructionDefinition']] as const) {
    for (const [wrapper, element] of [['Tags', 'Tag'], ['Parameters', 'Parameter'], ['LocalTags', 'LocalTag']]) {
      it.each([
        `<${wrapper} xmlns="urn:foreign"><${element} Name="Value"/></${wrapper}>`,
        `<${wrapper}><${element} xmlns="urn:foreign" Name="Value"/></${wrapper}>`,
        `<${wrapper}><EncryptedData>opaque declarations</EncryptedData></${wrapper}>`,
        `<${wrapper}><![CDATA[opaque declarations]]></${wrapper}>`,
      ])(`does not establish ${kind} ${wrapper} absence from unsupported collection %s`, async body => {
        const path = ownerPath('P', kind);
        const input = await indexed({ [path]: `<${ownerElement} Name="P">${body}</${ownerElement}>` });
        expect(input.index.diagnostics).toContainEqual(expect.objectContaining({ code: 'INVALID_PREVIEW_METADATA', path }));
      });
    }
    it.each(['EncodedData', 'EncryptedData', 'ExternalContent'])(`does not establish ${kind} declaration absence from %s owner content`, async element => {
      const path = ownerPath('P', kind);
      const input = await indexed({ [path]: `<${ownerElement} Name="P"><${element}>opaque declarations</${element}></${ownerElement}>` });
      expect(input.index.diagnostics).toContainEqual(expect.objectContaining({ code: 'INVALID_PREVIEW_METADATA', path }));
    });
    it.each(['', '<Tags/><Parameters/><LocalTags/>', '<Description>owner description</Description><Tags> \t\r\n</Tags><Routines><Routine Name="Main"><EncryptedData>unrelated routine</EncryptedData></Routine></Routines>'])(
      `retains known ${kind} declaration absence with supported empty collections %s`, async body => {
        const input = await indexed({ [ownerPath('P', kind)]: `<${ownerElement} Name="P">${body}</${ownerElement}>` });
        expect(input.index.diagnostics).toEqual([]);
        expect(input.index.declarations).toEqual([]);
      },
    );
  }

  it.each([
    '<Members xmlns="urn:foreign"><Member Name="Value" DataType="DINT"/></Members>',
    '<Members><Member xmlns="urn:foreign" Name="Value" DataType="DINT"/></Members>',
    '<Members><EncryptedData>opaque members</EncryptedData></Members>',
  ])('keeps unsupported data type member content unavailable without inventing an empty type: %s', async members => {
    const path = `${root}/DataTypes/Record.xml`;
    const input = await indexed({ [path]: `<DataType Name="Record" Family="NoFamily" Class="User">${members}</DataType>` });
    const loaded = await loadExplodedPreviewDeclaration(input.source, input.index, input.index.declarations[0]);
    expect(loaded.sourcePath).toBe(path);
    expect(loaded.model).toBeUndefined();
    expect(loaded.diagnostics.length).toBeGreaterThan(0);
  });
});
