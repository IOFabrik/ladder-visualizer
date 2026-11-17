import type { ExplodedPreviewRevision } from '../parsers/exploded-preview/open-exploded-preview';
import { openedPreviewStates } from '../parsers/exploded-preview/open-exploded-preview';
import type { PreviewLayoutEntry } from '../parsers/exploded-preview/v2/layout';
import { groupedAttribute } from '../parsers/exploded-preview/v2/shared/read-root-attributes';
import type { PlcResource } from '../types';

type OwnerKind = 'program' | 'aoi';
interface Header { kind: string; name?: string; namespace: string; opaque: boolean }
interface Scope { family: string; kind: string; name?: string; owner?: { kind: OwnerKind; name: string } }
interface OwnerEvidence { kind: OwnerKind; name?: string; unknown: boolean; directory: string }

const ownerRoot = (kind: OwnerKind) => kind === 'program' ? 'Program' : 'AddOnInstructionDefinition';
const ownerFamily = (kind: OwnerKind) => kind === 'program' ? 'Programs' : 'AddOnInstructionDefinitions';

/** The strict XML reader has already interpreted these native headers. Never decode again. */
function header(revision: ExplodedPreviewRevision, path: string): Header | undefined {
  const assembly = openedPreviewStates.get(revision)?.assembly;
  const file = assembly?.files.get(path);
  if (!file) return undefined;
  const root = file.ordered.find(node => assembly!.origins.has(node));
  const origin = root && assembly!.origins.get(root);
  if (!origin) return undefined;
  const attributes = origin.native.attributes;
  const name = attributes.Name === undefined ? undefined : groupedAttribute(attributes.Name);
  const opaque = origin.sourceElement.name === 'EncodedData';
  return { kind: opaque ? groupedAttribute(attributes.EncodedType ?? '') : origin.sourceElement.name,
    namespace: origin.native.namespace, opaque, ...(name ? { name } : {}) };
}

function mayContain(candidate: Header | undefined, kind: string, name?: string): boolean {
  return !candidate || candidate.namespace === '' && candidate.kind === kind && (!candidate.name || !name || candidate.name === name);
}

function unknownContents(revision: ExplodedPreviewRevision, path: string): boolean {
  const root = header(revision, path);
  return revision.availability.find(entry => entry.path === path)?.state === 'unavailable'
    // Readable bytes cannot establish absence when the native declaration has no source name.
    || !!root && root.namespace === '' && (root.opaque || !root.name);
}

/** Directory spelling identifies physical ownership; only parsed descriptors establish semantic names. */
function owners(revision: ExplodedPreviewRevision): OwnerEvidence[] {
  const assembly = openedPreviewStates.get(revision)?.assembly;
  const groups = new Map<string, { kind: OwnerKind; entries: PreviewLayoutEntry[] }>();
  for (const entry of revision.layout.entries) {
    if (!entry.owner) continue;
    const group = groups.get(entry.owner.directory) ?? { kind: entry.owner.kind, entries: [] };
    group.entries.push(entry); groups.set(entry.owner.directory, group);
  }
  const result: OwnerEvidence[] = [];
  for (const [directory, group] of groups) {
    const attached = (group.kind === 'program' ? assembly?.programs : assembly?.aois)?.find(owner => owner.directory === directory);
    const descriptor = attached?.descriptor.path
      ?? group.entries.find(entry => entry.role === 'descriptor' && assembly?.files.has(entry.path))?.path;
    const identity = descriptor ? header(revision, descriptor) : undefined;
    // A safely parsed wildcard owner cannot conceal a standard PLC owner.
    if (identity && (identity.namespace !== '' || identity.kind !== ownerRoot(group.kind))) continue;
    result.push({ directory, kind: group.kind, ...(identity?.name ? { name: identity.name } : {}),
      unknown: !descriptor || !identity?.name || unknownContents(revision, descriptor) });
  }
  return result;
}

function scopeOf(revision: ExplodedPreviewRevision, resource: PlcResource): Scope | undefined {
  const resources = revision.parseResult.data?.resources ?? [];
  if (resource.kind === 'rung') {
    const routine = resources.find(item => item.id === resource.ownerId);
    return routine && scopeOf(revision, routine);
  }
  const name = resource.data.name;
  if (resource.kind === 'controller') return undefined;
  if (resource.kind === 'program' || resource.kind === 'aoi') {
    return { family: ownerFamily(resource.kind), kind: ownerRoot(resource.kind), name };
  }
  const family = ({ routine: 'Routines', tag: 'Tags', dataType: 'DataTypes', module: 'Modules' } as const)[resource.kind];
  const kind = ({ routine: 'Routine', tag: 'Tag', dataType: 'DataType', module: 'Module' } as const)[resource.kind];
  const owner = resources.find(item => item.id === resource.ownerId);
  return { family, kind, name, ...(owner?.kind === 'program' || owner?.kind === 'aoi'
    ? { owner: { kind: owner.kind, name: owner.data.name } } : {}) };
}

/**
 * Could this captured revision conceal a counterpart to a resource from the other side?
 * Absence of a normalized entry is proof only when its physical declaration namespace is known.
 */
export function unknownPreviewCounterpart(
  revision: ExplodedPreviewRevision, otherRevision: ExplodedPreviewRevision, resource: PlcResource,
): boolean {
  if (!revision.parseResult.success || !revision.parseResult.data) return true;
  const scope = scopeOf(otherRevision, resource);
  if (!scope) return false;
  const physicalOwners = owners(revision);
  if (scope.owner) {
    const possible = physicalOwners.filter(owner => owner.kind === scope.owner!.kind
      && (!owner.name || owner.name === scope.owner!.name));
    if (possible.some(owner => owner.unknown)) return true;
    const directories = new Set(possible.map(owner => owner.directory));
    return revision.layout.entries.some(entry => entry.owner && directories.has(entry.owner.directory)
      && entry.collection === scope.family && entry.role !== 'structured-text'
      && unknownContents(revision, entry.path) && mayContain(header(revision, entry.path), scope.kind, scope.name));
  }
  if (scope.family === 'Programs' || scope.family === 'AddOnInstructionDefinitions') {
    const kind = scope.family === 'Programs' ? 'program' : 'aoi';
    return physicalOwners.some(owner => owner.kind === kind && owner.unknown
      && (!owner.name || !scope.name || owner.name === scope.name));
  }
  return revision.layout.entries.some(entry => !entry.owner && entry.collection === scope.family
    && entry.role === 'collection' && unknownContents(revision, entry.path)
    && mayContain(header(revision, entry.path), scope.kind, scope.name));
}

/** Tasks are controller fields, rather than PlcResource entries. */
export function unknownPreviewTaskCounterpart(revision: ExplodedPreviewRevision, name: string): boolean {
  if (!revision.parseResult.success || !revision.parseResult.data) return true;
  return revision.layout.entries.some(entry => !entry.owner && entry.collection === 'Tasks'
    && entry.role === 'collection' && unknownContents(revision, entry.path)
    && mayContain(header(revision, entry.path), 'Task', name));
}
