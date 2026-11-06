import type { PlcDocument, PlcResource, PlcSourceLookup, PlcSourceOrigin } from '../../types/normalized';
import type { PreviewSnapshot } from './inventory';
import type { PreviewFileOrigin } from './v2/shared/read-xml-collection';

const empty = Object.freeze([]);
export const emptySourceLookup: PlcSourceLookup = Object.freeze({ resolveSource: () => empty, ownersOf: () => empty });
const hasOwn = (value: object, key: string) => Object.prototype.hasOwnProperty.call(value, key);
type FieldSources = { locations: PlcSourceOrigin[]; textLength?: number };

/** Build once while the opening operation is live; subsequent lookup never reads or decodes. */
export function createPreviewSourceLookup(
  document: PlcDocument, origins: ReadonlyMap<string, PreviewFileOrigin>, snapshot: PreviewSnapshot,
): PlcSourceLookup {
  const resources = new Map(document.resources.map(resource => [resource.id, resource]));
  const resourcePaths = new Map(document.resources.map(resource => [resource.sourcePath, resource.id]));
  const headers = new Map<string, { location: PlcSourceOrigin; physical: PreviewFileOrigin; attributes: ReadonlySet<string> }>();
  const leaves = new Map<string, PlcSourceOrigin>();
  const fields = new Map<string | undefined, Map<string, FieldSources>>();
  const ownerFiles = new Map<string, Set<string>>();
  const own = (file: string, owner: string | undefined) => {
    if (!owner || !resources.has(owner)) return;
    const paths = ownerFiles.get(owner) ?? new Set<string>();
    paths.add(file); ownerFiles.set(owner, paths);
  };
  for (const header of document.sourceElements ?? []) {
    const physical = origins.get(header.sourcePath);
    if (!physical) continue;
    snapshot.operation.check(physical.path);
    const resourceId = resourcePaths.get(header.sourcePath) ?? headers.get(header.parentPath ?? '')?.location.resourceId;
    const text = 'kind' in physical ? { kind: physical.kind, ...(physical.line !== undefined ? { line: physical.line } : {}),
      ...(physical.onlineEditType !== undefined ? { onlineEditType: physical.onlineEditType } : {}) } : {};
    const location = Object.freeze({ filePath: physical.path, sourcePath: 'kind' in physical
      ? physical.line === undefined ? '' : `#L${physical.line}` : physical.sourceElement.sourcePath, ...text,
      logicalPath: header.sourcePath, ...(resourceId ? { resourceId } : {}), derived: false });
    headers.set(header.sourcePath, { location, physical, attributes: new Set(Object.keys(header.attributes)) });
    own(physical.path, resourceId);
  }
  const member = (path: string, headerPath: string): PlcSourceOrigin => {
    const { location, physical } = headers.get(headerPath)!;
    const memberPath = path.slice(headerPath.length);
    const derived = memberPath.startsWith('/@') && !!physical.derivedAttributes?.includes(memberPath.slice(2));
    return Object.freeze({ ...location, logicalPath: path, ...(memberPath && !('kind' in physical) ? { memberPath } : {}), derived });
  };
  for (const mapping of document.mappings) {
    snapshot.operation.check();
    // Only recorded leaves may project to a containing element. Arbitrary query
    // suffixes never use this ancestor walk.
    let headerPath = mapping.sourcePath;
    while (headerPath && !headers.has(headerPath)) headerPath = headerPath.slice(0, headerPath.lastIndexOf('/'));
    if (!headerPath) continue;
    const location = member(mapping.sourcePath, headerPath);
    leaves.set(mapping.sourcePath, location);
    own(location.filePath, mapping.resourceId);
    const scope = fields.get(mapping.resourceId) ?? new Map<string, FieldSources>();
    let entry = scope.get(mapping.field);
    if (!entry) {
      let value: unknown = mapping.resourceId === undefined ? document.source : resources.get(mapping.resourceId)?.data;
      for (const key of mapping.field.split('.')) value = value !== null && typeof value === 'object' && hasOwn(value, key)
        ? (value as Record<string, unknown>)[key] : undefined;
      entry = { locations: [], ...(typeof value === 'string' ? { textLength: value.length } : {}) };
      scope.set(mapping.field, entry); fields.set(mapping.resourceId, scope);
    }
    entry.locations.push(Object.freeze({ ...location, ...(mapping.resourceId ? { resourceId: mapping.resourceId } : {}), field: mapping.field }));
  }
  const owners = new Map<string, readonly PlcResource[]>(), lists = new Map<string, PlcResource[]>();
  for (const resource of document.resources) for (const file of ownerFiles.get(resource.id) ?? []) {
    snapshot.operation.check(file);
    const list = lists.get(file) ?? []; list.push(resource); lists.set(file, list);
  }
  for (const [file, list] of lists) owners.set(file, Object.freeze(list));
  for (const scope of fields.values()) for (const entry of scope.values()) Object.freeze(entry.locations);
  return Object.freeze<PlcSourceLookup>({
    resolveSource(query) {
      if (typeof query === 'string') {
        const known = headers.get(query)?.location ?? leaves.get(query);
        if (known) return Object.freeze([known]);
        const attribute = /^(.*)\/@([^/]+)$/.exec(query), header = attribute && headers.get(attribute[1]);
        return header && header.attributes.has(attribute![2]) && (!('kind' in header.physical) && hasOwn(header.physical.sourceElement.attributes, attribute![2])
          || header.physical.derivedAttributes?.includes(attribute![2]))
          ? Object.freeze([member(query, attribute![1])]) : empty;
      }
      const entry = query && fields.get(query.resourceId)?.get(query.field);
      if (!entry) return empty;
      const span = query.textSpan;
      if (span === undefined) return entry.locations;
      if (query.field !== 'raw' || resources.get(query.resourceId ?? '')?.kind !== 'rung'
        || entry.textLength === undefined || !Number.isSafeInteger(span.start) || !Number.isSafeInteger(span.end)
        || span.start < 0 || span.end < span.start || span.end > entry.textLength) return empty;
      const textSpan = Object.freeze({ start: span.start, end: span.end });
      return Object.freeze(entry.locations.map(location => Object.freeze({ ...location, textSpan })));
    },
    ownersOf(path) {
      const canonical = snapshot.getEntry(path)?.path;
      return canonical ? owners.get(canonical) ?? empty : empty;
    },
  });
}
