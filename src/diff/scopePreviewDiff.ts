import type { ExplodedPreviewRevision } from '../parsers/exploded-preview/open-exploded-preview';
import type { PlcResource } from '../types';
import { groupedAttribute } from '../parsers/exploded-preview/v2/shared/read-root-attributes';
import type { L5XDiff, PropertyChange, RoutineDiff } from './types';

export interface PreviewScopeIndex {
  readonly resources: readonly PlcResource[];
  readonly byId: ReadonlyMap<string, PlcResource>;
  readonly bySource: ReadonlyMap<string, PlcResource>;
  touches(value: unknown, file: string, property?: string): boolean;
  sourceTouches(path: string | undefined, file: string): boolean;
}

/** Index the original normalized objects and their physical field evidence once per revision. */
export function previewScopeIndex(revision: ExplodedPreviewRevision): PreviewScopeIndex {
  const document = revision.parseResult.data, resources = document?.resources ?? [];
  const byId = new Map(resources.map(resource => [resource.id, resource]));
  const bySource = new Map(resources.map(resource => [resource.sourcePath, resource]));
  const objects = new Map<object, { resource: PlcResource; prefix: string; sourcePath?: string }>();
  const fields = new Map<PlcResource, Map<string, Set<string>>>();
  const headers = new Map(document?.sourceElements?.map(element => [element.sourcePath, element]) ?? []);
  const register = (resource: PlcResource, values: readonly unknown[], prefix: string, collection?: string, element?: string) => values.forEach((value, index) => {
    if (!value || typeof value !== 'object') return;
    const sourcePath = collection && element ? `${resource.sourcePath}/${collection}[1]/${element}[${index + 1}]` : undefined;
    const header = sourcePath ? headers.get(sourcePath) : undefined;
    const nativeName = header?.attributes.Name;
    const normalizedName = 'name' in value ? value.name : undefined;
    // Local array position still identifies the captured declaration when its
    // name is missing. It never establishes a cross-revision counterpart.
    const sameName = nativeName === undefined || nativeName === ''
      ? normalizedName === undefined || normalizedName === '' : groupedAttribute(nativeName) === normalizedName;
    const confirmed = header?.name === element && sameName ? sourcePath : undefined;
    objects.set(value, { resource, prefix: `${prefix}.${index}`, ...(confirmed ? { sourcePath: confirmed } : {}) });
    if (confirmed) {
      const fieldIndex = fields.get(resource) ?? new Map<string, Set<string>>(); fields.set(resource, fieldIndex);
      const paths = fieldIndex.get(prefix) ?? new Set<string>(); fieldIndex.set(prefix, paths);
      for (const origin of revision.resolveSource(confirmed)) if (!origin.derived) paths.add(origin.filePath);
    }
  });
  for (const resource of resources) {
    objects.set(resource.data, { resource, prefix: '' });
    if (resource.kind === 'controller') register(resource, resource.data.tasks ?? [], 'tasks', 'Tasks', 'Task');
    if (resource.kind === 'program') {
      register(resource, resource.data.parameters ?? [], 'parameters', 'Parameters', 'Parameter'); register(resource, resource.data.localTags ?? [], 'localTags', 'LocalTags', 'LocalTag');
    }
    if (resource.kind === 'aoi') {
      register(resource, resource.data.parameters, 'parameters', 'Parameters', 'Parameter'); register(resource, resource.data.localTags, 'localTags', 'LocalTags', 'LocalTag');
    }
    if (resource.kind === 'dataType') register(resource, resource.data.members, 'members', 'Members', 'Member');
    if (resource.kind === 'routine') register(resource, resource.data.stContent ?? [], 'stContent');
  }
  for (const mapping of document?.mappings ?? []) {
    const resource = mapping.resourceId && (byId.get(mapping.resourceId) ?? bySource.get(mapping.resourceId));
    if (!resource) continue;
    const origins = revision.resolveSource(mapping.sourcePath).filter(origin => !origin.derived);
    if (!origins.length) continue;
    const index = fields.get(resource) ?? new Map<string, Set<string>>(); fields.set(resource, index);
    let field = mapping.field;
    while (field) {
      const paths = index.get(field) ?? new Set<string>();
      for (const origin of origins) paths.add(origin.filePath);
      index.set(field, paths);
      const boundary = field.lastIndexOf('.'); field = boundary < 0 ? '' : field.slice(0, boundary);
    }
  }
  const sourceTouches = (path: string | undefined, file: string) => !!path && revision.resolveSource(path).some(origin => !origin.derived && origin.filePath === file);
  return {
    resources, byId, bySource, sourceTouches,
    touches(value, file, property) {
      if (!value || typeof value !== 'object') return false;
      const object = objects.get(value);
      if (!object) return false;
      const { resource, prefix } = object;
      const alias = property === 'memberOrder' ? 'members' : property === 'parameterOrder' ? 'parameters' : property;
      if (alias === undefined && !prefix) return sourceTouches(resource.sourcePath, file);
      const field = [prefix, alias].filter(Boolean).join('.');
      if (fields.get(resource)?.get(field)?.has(file)) return true;
      if (object.sourcePath && sourceTouches(object.sourcePath, file)) return true;
      // These supported values come from preserved source representations rather
      // than leaf mappings. Resolve their actual physical elements, not the owner.
      const representations: Record<string, readonly string[]> = resource.kind === 'tag'
        ? { data: ['Data'], value: ['Data'], forceData: ['ForceData'], comments: ['Comments'] }
        : resource.kind === 'module' ? { ports: ['Ports'], connections: ['Communications'] } : {};
      if (!prefix && representations[field]?.some(element => sourceTouches(`${resource.sourcePath}/${element}[1]`, file))) return true;
      // The FBD reader preserves its complete direct source body; inferred ports have no field mappings.
      return !prefix && field === 'fbd' && sourceTouches(`${resource.sourcePath}/FBDContent[1]`, file);
    },
  };
}

/** Restrict existing Rockwell change records to fields backed by the selected physical file. */
export function scopePreviewDiff(diff: L5XDiff, previous: PreviewScopeIndex, current: PreviewScopeIndex,
  oldPath: string, newPath: string, blocked: ReadonlySet<unknown> = new Set()): L5XDiff {
  const touches = (oldValue: unknown, newValue: unknown, field?: string) => blocked.has(oldValue) || blocked.has(newValue)
    ? false : previous.touches(oldValue, oldPath, field) || current.touches(newValue, newPath, field);
  const properties = (oldValue: unknown, newValue: unknown, changes?: PropertyChange[]) => changes?.filter(change => touches(oldValue, newValue, change.property));
  const oldController = previous.resources.find(resource => resource.kind === 'controller')?.data;
  const newController = current.resources.find(resource => resource.kind === 'controller')?.data;
  const routine = (item: RoutineDiff): RoutineDiff | undefined => {
    if (item.kind !== 'modified') return touches(item.oldRoutine, item.newRoutine) ? item : undefined;
    const propertyChanges = properties(item.oldRoutine, item.newRoutine, item.propertyChanges);
    const rungDiffs = item.rungDiffs?.filter(rung => touches(rung.oldRung, rung.newRung));
    const stDiff = touches(item.oldRoutine, item.newRoutine, 'stContent') ? item.stDiff : undefined;
    const fbdDiff = touches(item.oldRoutine, item.newRoutine, 'fbd') ? item.fbdDiff : undefined;
    const editComparisons = item.editComparisons?.filter(edit => {
      const lineTouches = (value: typeof edit.previous, index: PreviewScopeIndex, path: string) =>
        value?.rungs.some(rung => index.touches(rung, path)) || value?.stContent?.some(line => index.touches(line, path));
      if (lineTouches(edit.previous, previous, oldPath) || lineTouches(edit.current, current, newPath)) return true;
      // Body presence and edit-label edits belong to their exact source elements.
      return (!edit.previous || !edit.current) && (previous.sourceTouches(edit.previousSourcePath, oldPath) || current.sourceTouches(edit.currentSourcePath, newPath));
    });
    if (!propertyChanges?.length && !rungDiffs?.length && !stDiff && !fbdDiff?.hasChanges && !editComparisons?.some(edit => edit.state === 'changed')) return undefined;
    return { ...item, propertyChanges, rungDiffs, stDiff, fbdDiff, editComparisons };
  };
  const programs = diff.programs.flatMap(item => {
    const directOwner = item.kind !== 'modified' && touches(item.oldProgram, item.newProgram);
    const propertyChanges = properties(item.oldProgram, item.newProgram, item.propertyChanges);
    const routineDiffs = item.routineDiffs.map(routine).filter((item): item is RoutineDiff => !!item);
    const tagDiffs = item.tagDiffs.flatMap(tag => {
      const propertyChanges = properties(tag.oldTag, tag.newTag, tag.propertyChanges);
      return tag.kind === 'modified' ? propertyChanges?.length ? [{ ...tag, propertyChanges }] : [] : touches(tag.oldTag, tag.newTag) ? [tag] : [];
    });
    const parameterDiffs = item.parameterDiffs?.flatMap(parameter => {
      const propertyChanges = properties(parameter.oldParameter, parameter.newParameter, parameter.propertyChanges);
      return parameter.kind === 'modified' ? propertyChanges?.length ? [{ ...parameter, propertyChanges }] : [] : touches(parameter.oldParameter, parameter.newParameter) ? [parameter] : [];
    });
    const localTagDiffs = item.localTagDiffs?.flatMap(tag => {
      const propertyChanges = properties(tag.oldTag, tag.newTag, tag.propertyChanges);
      return tag.kind === 'modified' ? propertyChanges?.length ? [{ ...tag, propertyChanges }] : [] : touches(tag.oldTag, tag.newTag) ? [tag] : [];
    });
    return directOwner || propertyChanges?.length || routineDiffs.length || tagDiffs.length || parameterDiffs?.length || localTagDiffs?.length
      ? [{ ...item, ...(item.kind !== 'modified' && !directOwner ? { contextOnly: true } : {}), propertyChanges, routineDiffs, tagDiffs, parameterDiffs, localTagDiffs }] : [];
  });
  const aois = diff.aois.flatMap(item => {
    const directOwner = item.kind !== 'modified' && touches(item.oldAOI, item.newAOI);
    const propertyChanges = properties(item.oldAOI, item.newAOI, item.propertyChanges);
    const routineDiffs = item.routineDiffs?.map(routine).filter((item): item is RoutineDiff => !!item);
    const parameterDiffs = item.parameterDiffs?.flatMap(parameter => {
      const propertyChanges = properties(parameter.oldParameter, parameter.newParameter, parameter.propertyChanges);
      return parameter.kind === 'modified' ? propertyChanges?.length ? [{ ...parameter, propertyChanges }] : []
        : touches(parameter.oldParameter, parameter.newParameter) ? [parameter] : [];
    });
    const localTagDiffs = item.localTagDiffs?.flatMap(tag => {
      const propertyChanges = properties(tag.oldTag, tag.newTag, tag.propertyChanges);
      return tag.kind === 'modified' ? propertyChanges?.length ? [{ ...tag, propertyChanges }] : []
        : touches(tag.oldTag, tag.newTag) ? [tag] : [];
    });
    return directOwner || propertyChanges?.length || routineDiffs?.length || parameterDiffs?.length || localTagDiffs?.length
      ? [{ ...item, ...(item.kind !== 'modified' && !directOwner ? { contextOnly: true } : {}), propertyChanges, routineDiffs, parameterDiffs, localTagDiffs }] : [];
  });
  const tags = diff.tags.flatMap(item => {
    const propertyChanges = properties(item.oldTag, item.newTag, item.propertyChanges);
    return item.kind === 'modified' ? propertyChanges?.length ? [{ ...item, propertyChanges }] : [] : touches(item.oldTag, item.newTag) ? [item] : [];
  });
  const dataTypes = diff.dataTypes.flatMap(item => {
    if (item.kind !== 'modified') return touches(item.oldDataType, item.newDataType) ? [item] : [];
    const propertyChanges = properties(item.oldDataType, item.newDataType, item.propertyChanges);
    const memberDiffs = item.memberDiffs.flatMap(member => {
      const propertyChanges = properties(member.oldMember, member.newMember, member.propertyChanges);
      return member.kind === 'modified' ? propertyChanges?.length ? [{ ...member, propertyChanges }] : [] : touches(member.oldMember, member.newMember) ? [member] : [];
    });
    return propertyChanges?.length || memberDiffs.length ? [{ ...item, propertyChanges, memberDiffs }] : [];
  });
  const modules = diff.modules.flatMap(item => {
    const propertyChanges = properties(item.oldModule, item.newModule, item.propertyChanges);
    return item.kind === 'modified' ? propertyChanges?.length ? [{ ...item, propertyChanges }] : [] : touches(item.oldModule, item.newModule) ? [item] : [];
  });
  const tasks = diff.tasks?.flatMap(item => {
    const propertyChanges = properties(item.oldTask, item.newTask, item.propertyChanges);
    return item.kind === 'modified' ? propertyChanges?.length ? [{ ...item, propertyChanges }] : [] : touches(item.oldTask, item.newTask) ? [item] : [];
  });
  const correspondence = diff.correspondence?.filter(issue => issue.oldItems.some(item => blocked.has(item) || previous.touches(item, oldPath)) || issue.newItems.some(item => blocked.has(item) || current.touches(item, newPath)));
  const scoped = { controllerInfo: { changes: properties(oldController, newController, diff.controllerInfo.changes) ?? [] },
    programs, tags, dataTypes, aois, modules, tasks, ...(correspondence?.length ? { correspondence } : {}) };
  return scoped;
}
