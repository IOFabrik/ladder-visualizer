import type { NormalizedController, PlcDocument, PlcResource, PlcSourceElement } from '../types';
import { groupedAttribute } from '../parsers/exploded-preview/v2/shared/read-root-attributes';

/** Namespace evidence is local to this captured document; missing or repeated headers prove nothing. */
export function sourceNamespaces(document: PlcDocument) {
  const headers = new Map<string, PlcSourceElement[]>();
  for (const header of document.sourceElements ?? []) headers.set(header.sourcePath, [...(headers.get(header.sourcePath) ?? []), header]);
  const header = (path: string | undefined) => {
    const matches = path === undefined ? undefined : headers.get(path);
    return matches?.length === 1 ? matches[0] : undefined;
  };
  const foreign = (sourcePath: string | undefined) => {
    const own = header(sourcePath);
    if (!own) return false;
    if (own.name.includes(':')) return true;
    const visited = new Set<string>();
    let path = sourcePath;
    while (path && !visited.has(path)) {
      visited.add(path);
      const item = header(path);
      if (!item) return false;
      if (Object.prototype.hasOwnProperty.call(item.attributes, 'xmlns')) return item.attributes.xmlns !== '';
      path = item.parentPath ?? (path.lastIndexOf('/') > 0 ? path.slice(0, path.lastIndexOf('/')) : undefined);
    }
    return false;
  };
  const byId = new Map<string, PlcResource[]>();
  for (const resource of document.resources) byId.set(resource.id, [...(byId.get(resource.id) ?? []), resource]);
  const resourceForeign = (resource: PlcResource) => {
    const visited = new Set<PlcResource>();
    let current: PlcResource | undefined = resource;
    while (current && !visited.has(current)) {
      visited.add(current);
      if (foreign(current.sourcePath)) return true;
      const owners: PlcResource[] | undefined = current.ownerId === undefined ? undefined : byId.get(current.ownerId);
      current = owners?.length === 1 ? owners[0] : undefined;
    }
    return false;
  };
  return { header, foreign, resourceForeign };
}

/** Feed the existing engine native declarations while retaining the complete original objects. */
export function nativeComparisonView(document: PlcDocument, controller: NormalizedController,
  namespaces: ReturnType<typeof sourceNamespaces>, originals: Map<object, object>): NormalizedController {
  const resources = new Map<object, PlcResource[]>();
  for (const resource of document.resources) resources.set(resource.data, [...(resources.get(resource.data) ?? []), resource]);
  const pathOf = (value: object) => {
    const candidates = resources.get(value);
    return candidates?.length === 1 ? candidates[0].sourcePath : undefined;
  };
  const resourceCollection = <T extends object>(values: T[]) => {
    const kept = values.filter(value => {
      const candidates = resources.get(value);
      return candidates?.length !== 1 || !namespaces.resourceForeign(candidates[0]);
    });
    return kept.length === values.length ? values : kept;
  };
  const declarations = <T extends { name: string }>(owner: object, values: T[], collection: string, element: string) => {
    const ownerPath = pathOf(owner);
    if (!ownerPath) return values;
    const kept = values.filter((value, index) => {
      // Occurrence indices refer to the original, unfiltered declaration array.
      const path = `${ownerPath}/${collection}[1]/${element}[${index + 1}]`, header = namespaces.header(path);
      const name = header?.attributes.Name ?? '', normalizedName = value.name ?? '';
      const bound = header?.name === element && (name === normalizedName || groupedAttribute(name) === normalizedName);
      return !bound || !namespaces.foreign(path);
    });
    return kept.length === values.length ? values : kept;
  };
  const withCollections = <T extends object>(value: T, changes: Partial<T>): T => {
    if (Object.entries(changes).every(([key, next]) => (value as Record<string, unknown>)[key] === next)) return value;
    const view = { ...value, ...changes };
    originals.set(view, value);
    return view;
  };
  return withCollections(controller, {
    programs: resourceCollection(controller.programs).map(program => withCollections(program, {
      tags: resourceCollection(program.tags), routines: resourceCollection(program.routines),
      parameters: declarations(program, program.parameters ?? [], 'Parameters', 'Parameter'),
      localTags: declarations(program, program.localTags ?? [], 'LocalTags', 'LocalTag'),
    })),
    aois: resourceCollection(controller.aois).map(aoi => withCollections(aoi, {
      routines: resourceCollection(aoi.routines),
      parameters: declarations(aoi, aoi.parameters, 'Parameters', 'Parameter'),
      localTags: declarations(aoi, aoi.localTags, 'LocalTags', 'LocalTag'),
    })),
    dataTypes: resourceCollection(controller.dataTypes).map(type => withCollections(type, {
      members: declarations(type, type.members, 'Members', 'Member'),
    })),
    tags: resourceCollection(controller.tags), modules: resourceCollection(controller.modules),
    tasks: declarations(controller, controller.tasks ?? [], 'Tasks', 'Task'),
  });
}
