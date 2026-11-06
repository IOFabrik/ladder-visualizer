import type { PreviewSnapshot } from '../inventory';
import { readRootAttributes } from './shared/read-root-attributes';
import {
  readXmlCollection, type XmlAssemblyState, type XmlAttachment, type XmlFileRoot,
} from './shared/read-xml-collection';

type ModuleAttributes = { Name?: string; ParentModule?: string };
/** Pinned L5xDefaultConfig.SortModules: stable parent-first DFS over detached roots only. */
function orderModules(roots: readonly XmlFileRoot[], snapshot: PreviewSnapshot, state: XmlAssemblyState): XmlFileRoot[] {
  const firstByName = new Map<string | undefined, XmlFileRoot>();
  const named: XmlFileRoot[] = [], unnamed: XmlFileRoot[] = [];
  const attributes = new Map<XmlFileRoot, ModuleAttributes>();
  for (const root of roots) {
    snapshot.operation.check(root.path);
    const keys = readRootAttributes(root, snapshot, ['Name', 'ParentModule']);
    if (!keys) {
      state.diagnostics.push({ code: 'INVALID_PREVIEW_MODULE_ATTRIBUTES', path: root.path,
        message: 'The module dependency attributes cannot be interpreted safely.' });
      return [];
    }
    attributes.set(root, keys);
    // XML values retain outside spaces/case and distinguish missing from empty.
    const name = keys.Name;
    if (!firstByName.has(name)) firstByName.set(name, root);
    (name === undefined || name === '' ? unnamed : named).push(root);
  }
  const parents = new Map<XmlFileRoot, XmlFileRoot>();
  for (const root of named) {
    snapshot.operation.check(root.path);
    const parent = firstByName.get(attributes.get(root)!.ParentModule);
    if (parent && parent !== root) parents.set(root, parent);
  }
  const visited = new Set<XmlFileRoot>(), sorted: XmlFileRoot[] = [];
  for (const start of named) {
    snapshot.operation.check(start.path);
    const chain: XmlFileRoot[] = [], positions = new Map<XmlFileRoot, number>();
    let current: XmlFileRoot | undefined = start;
    // Each vertex has at most one parent; an explicit stack also bounds call depth.
    while (current && !visited.has(current)) {
      snapshot.operation.check(current.path);
      const cycle = positions.get(current);
      if (cycle !== undefined) {
        for (const root of chain.slice(cycle)) {
          snapshot.operation.check(root.path);
          state.diagnostics.push({ code: 'PREVIEW_MODULE_CYCLE', path: root.path,
            message: 'Module parent references form a cyclic dependency.' });
        }
        return [];
      }
      positions.set(current, chain.length);
      chain.push(current);
      current = parents.get(current);
    }
    while (chain.length) {
      const root = chain.pop()!;
      snapshot.operation.check(root.path);
      visited.add(root);
      sorted.push(root);
    }
  }
  // Native null/empty parent matching can visit an unnamed root above and then
  // append it again here. Both logical occurrences retain the physical origin.
  return sorted.concat(unnamed);
}

export function readModules(
  snapshot: PreviewSnapshot,
  entries: readonly { path: string }[],
  parent: XmlAttachment | undefined,
  state: XmlAssemblyState,
): void {
  readXmlCollection(snapshot, entries, parent, state, 3, roots => orderModules(roots, snapshot, state));
}
