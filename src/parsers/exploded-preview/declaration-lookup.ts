import { nameKey } from '../../names';
import { groupBy } from '../../source-elements';
import type { ExplodedPreviewDeclaration, ExplodedPreviewIndex } from './index-exploded-preview';

const lookups = new WeakMap<ExplodedPreviewIndex, ReturnType<typeof build>>();

function build(index: ExplodedPreviewIndex) {
  const byName = groupBy(index.declarations, item => nameKey(item.name));
  const byModuleType = groupBy(index.declarations.filter(item => item.moduleTag && item.dataType), item => nameKey(item.dataType));
  return {
    /** Every declaration with this name, in any scope. */
    named: (name: string): readonly ExplodedPreviewDeclaration[] => byName.get(nameKey(name)) ?? [],
    /** The module tags that have this data type. */
    moduleTagsOf: (dataType: string): readonly ExplodedPreviewDeclaration[] => byModuleType.get(nameKey(dataType)) ?? [],
  };
}

/** Lookups over one index. They are built once and shared, because an index does not change. */
export function declarationLookup(index: ExplodedPreviewIndex) {
  let lookup = lookups.get(index);
  if (!lookup) lookups.set(index, lookup = build(index));
  return lookup;
}
