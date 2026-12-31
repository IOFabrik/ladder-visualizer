import type { PlcDocument, PlcResource, PlcSourceElement } from './types';

/** Group items in their original order. */
export function groupBy<K, T>(items: readonly T[], keyFn: (item: T) => K): Map<K, T[]> {
  const groups = new Map<K, T[]>();
  for (const item of items) {
    const key = keyFn(item), group = groups.get(key);
    if (group) group.push(item);
    else groups.set(key, [item]);
  }
  return groups;
}

const lazy = <T>(build: () => T) => {
  let value: T | undefined;
  return () => value ??= build();
};

function buildIndex(document: PlcDocument) {
  const elements = document.sourceElements ?? [];
  const elementsByPath = new Map<string, PlcSourceElement>(), repeatedPaths = new Set<string>();
  for (const item of elements) {
    if (elementsByPath.has(item.sourcePath)) repeatedPaths.add(item.sourcePath);
    else elementsByPath.set(item.sourcePath, item);
  }
  const childrenByPath = lazy(() => groupBy(elements, item => item.parentPath));
  const resourcesByData = groupBy<object, PlcResource>(document.resources, item => item.data);
  const resourcesById = groupBy(document.resources, item => item.id);

  /** The one element at this path. Missing or repeated headers prove nothing. */
  const element = (path: string | undefined) => path === undefined || repeatedPaths.has(path) ? undefined : elementsByPath.get(path);
  const hasNamespaces = lazy(() => elements.some(item => item.name.includes(':')
    || Object.prototype.hasOwnProperty.call(item.attributes, 'xmlns')));
  const inForeignNamespace = new Map<string, boolean>();
  const inheritsForeignNamespace = (path: string): boolean => {
    const known = inForeignNamespace.get(path);
    if (known !== undefined) return known;
    inForeignNamespace.set(path, false); // Ends a cycle of parent paths.
    const own = element(path), parent = own?.parentPath ?? path.slice(0, Math.max(0, path.lastIndexOf('/')));
    const foreign = own !== undefined && (Object.prototype.hasOwnProperty.call(own.attributes, 'xmlns')
      ? own.attributes.xmlns !== '' : parent !== '' && inheritsForeignNamespace(parent));
    inForeignNamespace.set(path, foreign);
    return foreign;
  };
  /** Whether the document itself shows that the element at this path is not a Rockwell element. */
  const foreign = (path: string | undefined) => {
    if (!hasNamespaces()) return false;
    const own = element(path);
    return own !== undefined && (own.name.includes(':') || inheritsForeignNamespace(own.sourcePath));
  };
  const resourceForeign = (resource: PlcResource) => {
    const visited = new Set<PlcResource>();
    let current: PlcResource | undefined = resource;
    while (current && !visited.has(current)) {
      visited.add(current);
      if (foreign(current.sourcePath)) return true;
      const owners: PlcResource[] | undefined = current.ownerId === undefined ? undefined : resourcesById.get(current.ownerId);
      current = owners?.length === 1 ? owners[0] : undefined;
    }
    return false;
  };

  /** The element paths of objects inside a resource, from the fields that the parser read. */
  const mappedPaths = lazy(() => {
    const paths = new Map<unknown, string>();
    for (const mapping of document.mappings) {
      const attribute = mapping.sourcePath.lastIndexOf('/@');
      if (attribute < 0 || !mapping.resourceId) continue;
      const resources = resourcesById.get(mapping.resourceId);
      let owner: unknown = resources?.[resources.length - 1].data;
      for (const key of mapping.field.split('.').slice(0, -1)) {
        owner = owner && typeof owner === 'object' && Object.prototype.hasOwnProperty.call(owner, key)
          ? (owner as Record<string, unknown>)[key] : undefined;
      }
      if (owner && !paths.has(owner)) paths.set(owner, mapping.sourcePath.slice(0, attribute));
    }
    return paths;
  });
  /** The resource lists that contain each object. */
  const containingLists = lazy(() => groupBy<unknown, { item: unknown; ownerPath: string; field: string }>(
    document.resources.flatMap(resource => Object.entries(resource.data).flatMap(([field, items]) => Array.isArray(items)
      ? [...new Set<unknown>(items)].map(item => ({ item, ownerPath: resource.sourcePath, field: field.toLowerCase() })) : [])),
    entry => entry.item));
  const sourceElement = (value: object): PlcSourceElement | undefined => {
    const path = resourcesByData.get(value)?.[0].sourcePath ?? mappedPaths().get(value);
    const mapped = path === undefined ? undefined : elementsByPath.get(path);
    if (mapped || !('name' in value) || typeof value.name !== 'string') return mapped;
    // Some normalized declarations have no field mappings. Resolve only within
    // the original object's owning collection, never by a global name search.
    for (const { ownerPath, field } of containingLists().get(value) ?? []) {
      const containers = new Set((childrenByPath().get(ownerPath) ?? [])
        .filter(item => item.name.toLowerCase() === field).map(item => item.sourcePath));
      const matches = [...containers].flatMap(container => childrenByPath().get(container) ?? [])
        .filter(item => item.attributes.Name === value.name);
      if (matches.length === 1) return matches[0];
    }
    return undefined;
  };

  return {
    recorded: document.sourceElements !== undefined,
    element, foreign, resourceForeign, sourceElement, childrenByPath, resourcesByData,
    foreignElements: lazy(() => elements.filter(item => foreign(item.sourcePath))),
    resourcesByPath: lazy(() => groupBy(document.resources, item => item.sourcePath)),
    fragmentsByPath: lazy(() => groupBy(document.fragments, item => item.path)),
  };
}
export type DocumentIndex = ReturnType<typeof buildIndex>;

const indexes = new WeakMap<PlcDocument, DocumentIndex>();
/** Lookups over one parsed document. They are built once and shared, because a parsed document does not change. */
export function documentIndex(document: PlcDocument): DocumentIndex {
  let index = indexes.get(document);
  if (!index) indexes.set(document, index = buildIndex(document));
  return index;
}

/** Locate an original normalized object in its own document, including mapped children.
 * Object identity scopes lookup to this document; this does not pair revisions.
 */
export function findSourceElement(document: PlcDocument | undefined, value: object): PlcSourceElement | undefined {
  return document?.sourceElements && documentIndex(document).sourceElement(value);
}
