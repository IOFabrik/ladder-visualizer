import type { PreviewSnapshot } from '../../inventory';
import type { PreviewLayoutEntry } from '../layout';
import { projectInlineValues, readRootAttributes } from './read-root-attributes';
import { readRoutines } from './routines/read-routines';
import {
  compareProducerNames, findXmlAttachment, findXmlChild, readXmlCollection,
  type XmlAssemblyState, type XmlAttachment, type XmlFileRoot,
} from './read-xml-collection';

/** Physical ownership is independent of the descriptor's semantic XML Name. */
export interface PreviewOwner {
  readonly directory: string;
  readonly descriptor: XmlFileRoot;
  readonly attachment?: XmlAttachment;
  /** Owned child routes remain available to shared XML and later ST readers. */
  readonly entries: readonly PreviewLayoutEntry[];
}

export function readOwners(
  snapshot: PreviewSnapshot,
  entries: readonly PreviewLayoutEntry[],
  parent: XmlAttachment | undefined,
  state: XmlAssemblyState,
  kind: 'program' | 'aoi',
): PreviewOwner[] {
  const label = kind === 'program' ? 'program' : 'AOI';
  const code = kind === 'program' ? 'PROGRAM' : 'AOI';
  const collection = kind === 'program' ? 'Programs' : 'AddOnInstructionDefinitions';
  const groups = new Map<string, PreviewLayoutEntry[]>();
  const aliases = new Map<string, Set<string>>();
  for (const entry of entries) {
    if (entry.owner?.kind !== kind) continue;
    snapshot.operation.check(entry.path);
    const directory = entry.owner.directory;
    const files = groups.get(directory) ?? [];
    files.push(entry);
    groups.set(directory, files);
    // Match the snapshot's conservative Windows case policy. Distinct physical
    // spellings must not silently become one owner on a case-sensitive adapter.
    const key = directory.toUpperCase(), spellings = aliases.get(key) ?? new Set<string>();
    spellings.add(directory);
    aliases.set(key, spellings);
  }
  const selected = new Map<string, { directory: string; children: PreviewLayoutEntry[] }>();
  const orphan = (children: readonly PreviewLayoutEntry[]) => {
    for (const entry of children) {
      snapshot.operation.check(entry.path);
      state.diagnostics.push({ code: `ORPHAN_PREVIEW_${code}_ENTRY`, path: entry.path,
        message: `The ${label} child has no unambiguous attached owner descriptor.` });
    }
  };
  for (const [directory, files] of groups) {
    snapshot.operation.check(files[0].path);
    if (aliases.get(directory.toUpperCase())!.size > 1) {
      for (const entry of files) {
        snapshot.operation.check(entry.path);
        state.diagnostics.push({ code: `AMBIGUOUS_PREVIEW_${code}_DIRECTORY`, path: entry.path,
          message: `Case-inconsistent physical ${label} directories cannot be merged safely.` });
      }
      continue;
    }
    const basename = directory.slice(directory.lastIndexOf('/') + 1);
    const descriptors = files.filter(entry => entry.role === 'descriptor');
    const children = files.filter(entry => entry.role !== 'descriptor');
    const matching = descriptors.filter(entry => {
      snapshot.operation.check(entry.path);
      return compareProducerNames(entry.path.slice(entry.path.lastIndexOf('/') + 1, -4), basename) === 0;
    });
    for (const entry of descriptors) {
      snapshot.operation.check(entry.path);
      if (!matching.includes(entry)) state.diagnostics.push({ code: `UNEXPECTED_PREVIEW_${code}_DESCRIPTOR`, path: entry.path,
        message: `The owner-root XML filename does not match its physical ${label} directory.` });
    }
    if (matching.length !== 1) {
      const diagnostic = `${matching.length ? 'AMBIGUOUS' : 'MISSING'}_PREVIEW_${code}_DESCRIPTOR`;
      for (const path of matching.length ? matching.map(entry => entry.path) : [`${directory}/${basename}.xml`]) {
        state.diagnostics.push({ code: diagnostic, path, message: `The physical ${label} directory requires exactly one matching descriptor.` });
      }
      orphan(children);
      continue;
    }
    if (!parent) {
      state.diagnostics.push({ code: 'MISSING_PREVIEW_ATTACHMENT', path: matching[0].path,
        message: `The ${label} descriptor has no unique ${collection} parent in the controller skeleton.` });
      orphan(children);
      continue;
    }
    selected.set(matching[0].path, { directory, children });
  }
  const owners: PreviewOwner[] = [];
  // Matching descriptor stems have the same native sort keys as their owner
  // directories, so the shared flat reader also supplies producer owner order.
  readXmlCollection(snapshot, [...selected.keys()].map(path => ({ path })), parent, state, roots => {
    const attachedRoots: XmlFileRoot[] = [];
    for (const descriptor of roots) {
      snapshot.operation.check(descriptor.path);
      const group = selected.get(descriptor.path)!;
      if (!readRootAttributes(descriptor, snapshot, kind === 'program' ? ['Name', 'MainRoutineName'] : ['Name'])) {
        state.diagnostics.push({ code: `INVALID_PREVIEW_${code}_ATTRIBUTES`, path: descriptor.path,
          message: `The ${label} metadata attributes cannot be interpreted safely.` });
        continue;
      }
      if (kind === 'aoi') projectInlineValues(descriptor, snapshot, 3);
      const attachment = findXmlAttachment({ grouped: descriptor.decoded.xml, ordered: descriptor.decoded.ordered }, descriptor.name, { materializeEmpty: false });
      descriptor.grouped = descriptor.decoded.xml[descriptor.name];
      const tags = group.children.filter(entry => entry.role === 'collection' && entry.collection === 'Tags');
      if (tags.length) readXmlCollection(snapshot, tags, findXmlChild(attachment, 'Tags'), state);
      const owner = { directory: group.directory, descriptor, ...(attachment ? { attachment } : {}), entries: group.children };
      readRoutines(snapshot, owner, state);
      owners.push(owner);
      attachedRoots.push(descriptor);
    }
    return attachedRoots;
  });
  const attached = new Set(owners.map(owner => owner.descriptor.path));
  for (const [path, group] of selected) if (!attached.has(path)) orphan(group.children);
  return owners;
}
