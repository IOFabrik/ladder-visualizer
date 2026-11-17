import type { OrderedXmlNode, XmlNode } from '../../l5x/read-xml';
import type { PreviewSnapshot } from '../inventory';
import { createParseError } from '../../parse-error';
import type { XmlAssemblyState, XmlAttachment } from './shared/read-xml-collection';

interface Element {
  node: OrderedXmlNode;
  name: string;
  children: OrderedXmlNode[];
  grouped: unknown;
}
const object = (value: unknown): value is XmlNode => !!value && typeof value === 'object' && !Array.isArray(value);
const elementEntry = (node: OrderedXmlNode) => Object.entries(node).find(([name, value]) =>
  name !== ':@' && !name.startsWith('#') && !name.startsWith('?') && Array.isArray(value));

/** Pinned whole-document AOI order: dependency projection, then original hint preference. */
export function orderAois(snapshot: PreviewSnapshot, controller: XmlAttachment | undefined, state: XmlAssemblyState): void {
  if (!controller) return;
  const elements = (ordered: OrderedXmlNode[], grouped: unknown): Element[] => {
    const counts = new Map<string, number>(), result: Element[] = [];
    for (const node of ordered) {
      snapshot.operation.check(state.origins.get(node)?.path);
      const entry = elementEntry(node);
      if (!entry) continue;
      const [name, children] = entry, index = counts.get(name) ?? 0;
      counts.set(name, index + 1);
      const siblings = object(grouped) ? grouped[name] : undefined;
      result.push({ node, name, children: children as OrderedXmlNode[], grouped: Array.isArray(siblings) ? siblings[index] : siblings });
    }
    return result;
  };
  const children = (element: Element) => elements(element.children, element.grouped);
  const first = (element: Element, name: string) => children(element).find(child =>
    child.name === name && state.origins.get(child.node)!.native.namespace === '');
  const attribute = (element: Element, name: string) => state.origins.get(element.node)!.native.attributes[name];
  // This whole-document phase uses XElement.Element's first eligible child.
  // Detached attachment readers retain their stricter uniqueness requirement.
  const containers = elements(controller.ordered, controller.grouped);
  const container = (name: string) => containers.find(element => element.name === name
    && state.origins.get(element.node)!.native.namespace === '');
  const aoiContainer = container('AddOnInstructionDefinitions');
  if (!aoiContainer || !object(aoiContainer.grouped)) return;
  const parent = { ordered: aoiContainer.children, grouped: aoiContainer.grouped };
  const all = elements(parent.ordered, parent.grouped);
  if (!all.length) return;
  const named = all.filter(element => !!attribute(element, 'Name'));
  const unnamed = all.filter(element => !attribute(element, 'Name'));
  const byName = new Map<string, Element>();
  for (const element of named) if (!byName.has(attribute(element, 'Name')!)) byName.set(attribute(element, 'Name')!, element);

  // Definitions share a case-sensitive namespace; the first UDT/AOI wins lookup.
  const graph = new Map<string, { aoi: boolean; element: Element; dependencies: string[] }>();
  const types = container('DataTypes');
  for (const [definitions, aoi] of [[types ? elements(types.children, types.grouped) : [], false], [all, true]] as const) {
    for (const element of definitions) {
      const name = attribute(element, 'Name');
      if (name && !graph.has(name)) graph.set(name, { aoi, element, dependencies: [] });
    }
  }
  for (const [name, definition] of graph) {
    const explicit = first(definition.element, 'Dependencies');
    const references = explicit ? children(explicit).filter(child => child.name === 'Dependency' && state.origins.get(child.node)!.native.namespace === '')
      .map(child => attribute(child, 'Name'))
      : [['Members', 'Member'], ['Parameters', 'Parameter'], ['LocalTags', 'LocalTag']].flatMap(([container, item]) => {
        const group = first(definition.element, container);
        return group ? children(group).filter(child => child.name === item && state.origins.get(child.node)!.native.namespace === '')
          .map(child => attribute(child, 'DataType')) : [];
      });
    definition.dependencies = [...new Set(references.filter((dependency): dependency is string =>
      !!dependency && dependency !== name && graph.has(dependency)))];
  }

  const successors = new Map<Element, Element>(), hasPredecessor = new Set<Element>();
  for (const element of named) {
    const hint = first(element, 'L5XGitPrevAOI'), previous = hint && byName.get(attribute(hint, 'Name') ?? '');
    if (previous && previous !== element && !successors.has(previous)) {
      successors.set(previous, element);
      hasPredecessor.add(element);
    }
  }
  const preference = new Map<Element, number>();
  for (const head of named) {
    if (hasPredecessor.has(head)) continue;
    let current: Element | undefined = head;
    while (current && !preference.has(current)) {
      snapshot.operation.check(state.origins.get(current.node)!.path);
      preference.set(current, preference.size);
      current = successors.get(current);
    }
  }
  for (const element of named) if (!preference.has(element)) preference.set(element, preference.size);

  const dependents = new Map(named.map(element => [element, [] as Element[]]));
  const unplaced = new Map(named.map(element => [element, 0]));
  let traversalWork = 0;
  for (const element of named) {
    const path = state.origins.get(element.node)!.path;
    const name = attribute(element, 'Name')!, visited = new Set([name]), pending = [name];
    for (let index = 0; index < pending.length; index++) {
      snapshot.operation.check(path);
      for (const dependency of graph.get(pending[index])?.dependencies ?? []) {
        snapshot.operation.check(path);
        if (++traversalWork > snapshot.operation.limits.maxXmlNodes) {
          snapshot.operation.stop(createParseError(
            `AOI dependency traversal exceeds the node-derived ${snapshot.operation.limits.maxXmlNodes} work limit.`,
            { code: 'PREVIEW_AOI_GRAPH_LIMIT_EXCEEDED' }), path);
          snapshot.operation.check(path);
        }
        if (visited.has(dependency)) continue;
        visited.add(dependency);
        const required = graph.get(dependency)!.aoi ? byName.get(dependency) : undefined;
        if (required && required !== element) {
          dependents.get(required)!.push(element);
          unplaced.set(element, unplaced.get(element)! + 1);
        } else if (!graph.get(dependency)!.aoi) pending.push(dependency);
        // A reached AOI enforces its own prerequisites. Keeping those ancestors
        // again would retain a quadratic transitive closure for a simple chain.
      }
    }
  }
  // Unique hint positions provide a small binary min-heap without locale/string ordering.
  const ready: Element[] = [];
  const push = (element: Element) => {
    let index = ready.length;
    ready.push(element);
    while (index) {
      const parent = (index - 1) >> 1;
      if (preference.get(ready[parent])! < preference.get(element)!) break;
      ready[index] = ready[parent]; index = parent;
    }
    ready[index] = element;
  };
  const pop = () => {
    const result = ready[0], last = ready.pop()!;
    if (ready.length) {
      let index = 0;
      while (index * 2 + 1 < ready.length) {
        let child = index * 2 + 1;
        if (child + 1 < ready.length && preference.get(ready[child + 1])! < preference.get(ready[child])!) child++;
        if (preference.get(last)! < preference.get(ready[child])!) break;
        ready[index] = ready[child]; index = child;
      }
      ready[index] = last;
    }
    return result;
  };
  for (const [element, count] of unplaced) if (!count) push(element);
  const sorted: Element[] = [];
  while (ready.length) {
    const element = pop();
    snapshot.operation.check(state.origins.get(element.node)!.path);
    sorted.push(element);
    for (const dependent of dependents.get(element)!) {
      const count = unplaced.get(dependent)! - 1;
      unplaced.set(dependent, count);
      if (!count) push(dependent);
    }
  }
  if (sorted.length !== named.length) {
    for (const element of named) if (unplaced.get(element)) state.diagnostics.push({ code: 'PREVIEW_AOI_CYCLE',
      path: state.origins.get(element.node)!.path, message: 'Add-on instruction definitions form a cyclic dependency.' });
    return;
  }
  for (const element of named) {
    const hint = first(element, 'L5XGitPrevAOI');
    if (!hint || !object(element.grouped)) continue;
    const occurrence = children(element).filter(child => child.name === hint.name).findIndex(child => child.node === hint.node);
    const values = element.grouped[hint.name];
    if (Array.isArray(values)) {
      values.splice(occurrence, 1);
      if (values.length === 1) element.grouped[hint.name] = values[0];
    } else delete element.grouped[hint.name];
    element.children.splice(element.children.indexOf(hint.node), 1);
  }
  const ordered = [...sorted, ...unnamed];
  for (const element of all) delete parent.grouped[element.name];
  for (const element of ordered) {
    snapshot.operation.check(state.origins.get(element.node)!.path);
    const previous = parent.grouped[element.name];
    if (previous === undefined) parent.grouped[element.name] = element.grouped;
    else if (Array.isArray(previous)) previous.push(element.grouped);
    else parent.grouped[element.name] = [previous, element.grouped];
  }
  // Native detach/add leaves non-element container nodes in place before the elements.
  const retained = parent.ordered.filter(node => !elementEntry(node));
  parent.ordered.length = 0;
  for (const node of retained) parent.ordered.push(node);
  for (const element of ordered) parent.ordered.push(element.node);
}
