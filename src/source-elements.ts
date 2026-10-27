import type { PlcDocument, PlcSourceElement } from './types';

/** Locate an original normalized object in its own document, including mapped children.
 * Object identity is intentional: this does not match names or pair revisions.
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
  return document.sourceElements.find(element => element.sourcePath === path);
}
