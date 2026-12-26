import { expect, it } from 'vitest';
import { declarationLookup } from '../../src/parsers/exploded-preview/declaration-lookup';
import type { ExplodedPreviewDeclaration, ExplodedPreviewIndex } from '../../src/parsers/exploded-preview/index-exploded-preview';

const declaration = (name: string, fields: Partial<ExplodedPreviewDeclaration> = {}) =>
  ({ name, kind: 'tag', scope: 'controller', sourcePath: `${name}.xml`, attributes: {}, ...fields }) as ExplodedPreviewDeclaration;

it('finds declarations by name and module tags by data type, in any letter case', () => {
  const declarations = [
    declaration('Motor'), declaration('MOTOR', { kind: 'dataType' }), declaration('Pump', { dataType: 'Motor' }),
    declaration('Rack:I', { dataType: 'AB:Drive:I:0', moduleTag: { moduleName: 'Rack' } as ExplodedPreviewDeclaration['moduleTag'] }),
  ];
  const index = { declarations } as unknown as ExplodedPreviewIndex;
  const { named, moduleTagsOf } = declarationLookup(index);
  expect(named('motor')).toEqual([declarations[0], declarations[1]]);
  expect(named('Valve')).toEqual([]);
  expect(moduleTagsOf('ab:drive:i:0')).toEqual([declarations[3]]);
  expect(moduleTagsOf('Motor')).toEqual([]);
  expect(declarationLookup(index)).toBe(declarationLookup(index));
});
