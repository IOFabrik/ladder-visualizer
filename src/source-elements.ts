import type { PlcDocument, PlcSourceElement } from './types';

/** Locate an original normalized object in its own document, including mapped children.
 * Object identity scopes lookup to this document; this does not pair revisions.
 */
export function findSourceElement(document: PlcDocument | undefined, value: object): PlcSourceElement | undefined {
  if (!document?.sourceElements) return undefined;
  let path = document.resources.find(resource => resource.data === value)?.sourcePath;
  if (!path) {
    const resources = new Map(document.resources.map(resource => [resource.id, resource.data]));
    for (const mapping of document.mappings) {
      const attribute = mapping.sourcePath.lastIndexOf('/@');
      if (attribute < 0 || !mapping.resourceId) continue;
      let owner: unknown = resources.get(mapping.resourceId);
      for (const key of mapping.field.split('.').slice(0, -1)) {
        owner = owner && typeof owner === 'object' && Object.prototype.hasOwnProperty.call(owner, key)
          ? (owner as Record<string, unknown>)[key] : undefined;
      }
      if (owner === value) { path = mapping.sourcePath.slice(0, attribute); break; }
    }
  }
  const mapped = document.sourceElements.find(element => element.sourcePath === path);
  if (mapped || !('name' in value) || typeof value.name !== 'string') return mapped;
  // Some normalized declarations have no field mappings. Resolve only within
  // the original object's owning collection, never by a global name search.
  for (const resource of document.resources) {
    for (const [field, items] of Object.entries(resource.data)) {
      if (!Array.isArray(items) || !items.includes(value)) continue;
      const containers = document.sourceElements.filter(element => element.parentPath === resource.sourcePath
        && element.name.toLowerCase() === field.toLowerCase());
      const matches = document.sourceElements.filter(element => element.attributes.Name === value.name
        && containers.some(container => container.sourcePath === element.parentPath));
      if (matches.length === 1) return matches[0];
    }
  }
  return undefined;
}
