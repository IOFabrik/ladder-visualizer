import type { PreviewSnapshot } from '../inventory';
import {
  readXmlCollection, type XmlAssemblyState, type XmlAttachment, type XmlFileRoot,
} from './shared/read-xml-collection';

type ModuleAttributes = { Name?: string; ParentModule?: string };
const predefinedEntities: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'" };
const isXmlCharacter = (point: number) => point === 9 || point === 10 || point === 13
  || point >= 0x20 && point <= 0xd7ff || point >= 0xe000 && point <= 0xfffd
  || point >= 0x10000 && point <= 0x10ffff;

/** Interpret only the two graph attributes, without altering physical XML evidence. */
function moduleAttributes(root: XmlFileRoot, snapshot: PreviewSnapshot, state: XmlAssemblyState): ModuleAttributes | undefined {
  const source = root.decoded.content;
  const fail = () => {
    state.diagnostics.push({ code: 'INVALID_PREVIEW_MODULE_ATTRIBUTES', path: root.path,
      message: 'The module dependency attributes cannot be interpreted safely.' });
    return undefined;
  };
  let offset = source.startsWith('\uFEFF') ? 1 : 0;
  const skipSpace = () => {
    while (offset < source.length && /[ \t\r\n]/.test(source[offset])) {
      if ((offset & 1023) === 0) snapshot.operation.check(root.path);
      offset++;
    }
  };
  while (true) {
    snapshot.operation.check(root.path);
    skipSpace();
    const end = source.startsWith('<?', offset) ? ['?>', 2] as const
      : source.startsWith('<!--', offset) ? ['-->', 4] as const : undefined;
    if (!end) break;
    const closing = source.indexOf(end[0], offset + end[1]);
    if (closing < 0) return fail();
    offset = closing + end[0].length;
  }
  // The shared decoder may safely rewrite an element name such as toString.
  // Skip the already-validated physical name rather than matching its JS key.
  if (source[offset++] !== '<') return fail();
  const elementName = /[^ \t\r\n/>]+/y;
  elementName.lastIndex = offset;
  if (!elementName.test(source)) return fail();
  offset = elementName.lastIndex;
  const keys: ModuleAttributes = {};
  const attribute = /([^ \t\r\n=/>]+)[ \t\r\n]*=[ \t\r\n]*(?:"([^"]*)"|'([^']*)')/y;
  while (offset < source.length) {
    snapshot.operation.check(root.path);
    const previous = offset;
    skipSpace();
    if (source[offset] === '>' || source.startsWith('/>', offset)) return keys;
    if (offset === previous) return fail();
    attribute.lastIndex = offset;
    const match = attribute.exec(source);
    if (!match) return fail();
    offset = attribute.lastIndex;
    const name = match[1];
    if (name !== 'Name' && name !== 'ParentModule') continue;
    if (name in keys) return fail();
    const literal = match[2] ?? match[3];
    let checked = 0;
    for (const character of literal) {
      if ((checked++ & 1023) === 0) snapshot.operation.check(root.path);
      if (character === '<' || !isXmlCharacter(character.codePointAt(0)!)) return fail();
    }
    let valid = true;
    // XML normalizes literal whitespace BEFORE expanding references. Replace is
    // single-pass: an ampersand produced by &amp; must never be interpreted again.
    const raw = literal.replace(/\r\n?/g, '\n').replace(/[\t\n]/g, ' ');
    keys[name] = raw.replace(/&(?:amp;|lt;|gt;|quot;|apos;|#x[0-9A-Fa-f]+;|#[0-9]+;)|&/g, entity => {
      snapshot.operation.check(root.path);
      if (entity in predefinedEntities) return predefinedEntities[entity];
      const point = entity.startsWith('&#x') ? Number.parseInt(entity.slice(3, -1), 16) : Number.parseInt(entity.slice(2, -1), 10);
      if (isXmlCharacter(point)) return String.fromCodePoint(point);
      valid = false;
      return '';
    });
    if (!valid) return fail();
  }
  return fail();
}

/** Pinned L5xDefaultConfig.SortModules: stable parent-first DFS over detached roots only. */
function orderModules(roots: readonly XmlFileRoot[], snapshot: PreviewSnapshot, state: XmlAssemblyState): XmlFileRoot[] {
  const firstByName = new Map<string | undefined, XmlFileRoot>();
  const named: XmlFileRoot[] = [], unnamed: XmlFileRoot[] = [];
  const attributes = new Map<XmlFileRoot, ModuleAttributes>();
  for (const root of roots) {
    snapshot.operation.check(root.path);
    const keys = moduleAttributes(root, snapshot, state);
    if (!keys) return [];
    attributes.set(root, keys);
    // Match the existing decoder's view of native XElement serialization for
    // supported fields, while ordered/source metadata keeps the physical values.
    if (typeof root.grouped === 'object' && root.grouped !== null) {
      for (const name of ['Name', 'ParentModule'] as const) {
        const value = keys[name];
        if (value !== undefined) (root.grouped as Record<string, unknown>)[`@_${name}`] = value
          .replace(/\t/g, '&#x9;').replace(/\n/g, '&#xA;').replace(/\r/g, '&#xD;').trim();
      }
    }
    // XML values retain outside spaces/case and distinguish missing from empty.
    const name = keys.Name;
    if (!firstByName.has(name)) firstByName.set(name, root);
    (name === undefined || name === '' ? unnamed : named).push(root);
  }
  const parents = new Map<XmlFileRoot, XmlFileRoot>();
  for (const root of named) {
    snapshot.operation.check(root.path);
    const parent = firstByName.get(attributes.get(root)!.ParentModule);
    if (parent && parent !== root) parents.set(root, parent);
  }
  const visited = new Set<XmlFileRoot>(), sorted: XmlFileRoot[] = [];
  for (const start of named) {
    snapshot.operation.check(start.path);
    const chain: XmlFileRoot[] = [], positions = new Map<XmlFileRoot, number>();
    let current: XmlFileRoot | undefined = start;
    // Each vertex has at most one parent; an explicit stack also bounds call depth.
    while (current && !visited.has(current)) {
      snapshot.operation.check(current.path);
      const cycle = positions.get(current);
      if (cycle !== undefined) {
        for (const root of chain.slice(cycle)) {
          snapshot.operation.check(root.path);
          state.diagnostics.push({ code: 'PREVIEW_MODULE_CYCLE', path: root.path,
            message: 'Module parent references form a cyclic dependency.' });
        }
        return [];
      }
      positions.set(current, chain.length);
      chain.push(current);
      current = parents.get(current);
    }
    while (chain.length) {
      const root = chain.pop()!;
      snapshot.operation.check(root.path);
      visited.add(root);
      sorted.push(root);
    }
  }
  // Native null/empty parent matching can visit an unnamed root above and then
  // append it again here. Both logical occurrences retain the physical origin.
  return sorted.concat(unnamed);
}

export function readModules(
  snapshot: PreviewSnapshot,
  entries: readonly { path: string }[],
  parent: XmlAttachment | undefined,
  state: XmlAssemblyState,
): void {
  readXmlCollection(snapshot, entries, parent, state, roots => orderModules(roots, snapshot, state));
}
