import { nameKey, sameName } from './names';
import { groupBy } from './source-elements';
import type { ModulePort, NormalizedModule } from './types';

/** Exported module and bus relationships, independent of any viewer's presentation. */
export type ModuleHierarchyNode =
  | { kind: 'module'; module: NormalizedModule; unresolved?: true; children: ModuleHierarchyNode[] }
  | { kind: 'bus'; module: NormalizedModule; port: ModulePort; children: ModuleHierarchyNode[] }
  | { kind: 'buses'; module: NormalizedModule; children: ModuleHierarchyNode[] }
  | { kind: 'unresolved'; children: ModuleHierarchyNode[] };

/** Whether a port belongs to a chassis or a local bus. Only the address of such a port is a slot number. */
export const isBusPort = (port: ModulePort) => port.type === 'Backplane' || port.type === 'PointIO';

/** Preserve the production L5X hierarchy. Ambiguous and cyclic parents remain reachable. */
export function buildModuleHierarchy(modules: readonly NormalizedModule[]): ModuleHierarchyNode[] {
  const unresolved = new Set<number>();
  const named = groupBy(modules.map((_module, index) => index), index => nameKey(modules[index].name));
  const parents = modules.map((module, index) => {
    if (!module.parentModuleName) return undefined;
    const matches = named.get(nameKey(module.parentModuleName)) ?? [];
    // Only the local controller names itself as parent, through one of its own ports.
    if (matches.length === 1 && matches[0] === index
      && module.ports.some(port => port.id === module.parentPortId)) return undefined;
    if (matches.length !== 1) { unresolved.add(index); return undefined; }
    return matches[0];
  });
  const safe = parents.map((parent, index) => {
    const seen = new Set([index]);
    let cursor = parent;
    while (cursor !== undefined) {
      if (seen.has(cursor)) { unresolved.add(index); return undefined; }
      seen.add(cursor);
      cursor = parents[cursor];
    }
    return parent;
  });
  const nodes: Array<Extract<ModuleHierarchyNode, { kind: 'module' }>> = modules.map(module => ({ kind: 'module', module, children: [] }));
  const roots: ModuleHierarchyNode[] = [], orphans: ModuleHierarchyNode[] = [];
  nodes.forEach((node, index) => {
    if (unresolved.has(index)) orphans.push({ ...node, unresolved: true });
    else if (safe[index] !== undefined) nodes[safe[index]!].children.push(node);
    else roots.push(node);
  });
  if (orphans.length) roots.push({ kind: 'unresolved', children: orphans });

  const slot = (node: ModuleHierarchyNode) => node.kind === 'module' ? node.module.slot ?? Infinity : Infinity;
  const withPorts = (node: ModuleHierarchyNode): ModuleHierarchyNode => {
    const children = node.children.map(withPorts);
    if (node.kind !== 'module') return { ...node, children };
    const module = node.module;
    const buses = module.ports.filter(port => port.busSize !== undefined && isBusPort(port));
    if (!buses.length) return { ...node, children };
    const rest = [...children];
    const ports: ModuleHierarchyNode[] = buses.map(port => {
      const members = rest.filter(child => child.kind === 'module' && child.module.parentPortId === port.id);
      for (const child of members) rest.splice(rest.indexOf(child), 1);
      members.sort((left, right) => slot(left) - slot(right));
      return { kind: 'bus', module, port, children: members };
    });
    const ownBus = ports[buses.findIndex(port => port.id === module.parentPortId)];
    if (sameName(module.parentModuleName, module.name) && ownBus && !node.unresolved) {
      ownBus.children.unshift({ ...node, children: rest });
      ownBus.children.sort((left, right) => slot(left) - slot(right));
      return ports.length === 1 ? ownBus : { kind: 'buses', module, children: ports };
    }
    return { ...node, children: [...rest, ...ports] };
  };
  return roots.map(withPorts);
}
