import type { NormalizedController } from '../types';
import type { DocumentIndex } from '../source-elements';
import { groupedAttribute } from '../parsers/exploded-preview/v2/shared/read-root-attributes';

/** Feed the existing engine native declarations while retaining the complete original objects. */
export function nativeComparisonView(index: DocumentIndex, controller: NormalizedController,
  originals: Map<object, object>): NormalizedController {
  const pathOf = (value: object) => {
    const candidates = index.resourcesByData.get(value);
    return candidates?.length === 1 ? candidates[0].sourcePath : undefined;
  };
  const resourceCollection = <T extends object>(values: T[]) => {
    const kept = values.filter(value => {
      const candidates = index.resourcesByData.get(value);
      return candidates?.length !== 1 || !index.resourceForeign(candidates[0]);
    });
    return kept.length === values.length ? values : kept;
  };
  const declarations = <T extends { name: string }>(owner: object, values: T[], collection: string, element: string) => {
    const ownerPath = pathOf(owner);
    if (!ownerPath) return values;
    const kept = values.filter((value, position) => {
      // Occurrence indices refer to the original, unfiltered declaration array.
      const path = `${ownerPath}/${collection}[1]/${element}[${position + 1}]`, header = index.element(path);
      const name = header?.attributes.Name ?? '', normalizedName = value.name ?? '';
      const bound = header?.name === element && (name === normalizedName || groupedAttribute(name) === normalizedName);
      return !bound || !index.foreign(path);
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
