import type { PreviewSnapshot } from '../../inventory';
import type { XmlFileRoot } from './read-xml-collection';

const predefinedEntities: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'" };
const isXmlCharacter = (point: number) => point === 9 || point === 10 || point === 13
  || point >= 0x20 && point <= 0xd7ff || point >= 0xe000 && point <= 0xfffd
  || point >= 0x10000 && point <= 0x10ffff;

/**
 * Interpret selected physical root attributes once and project only their grouped
 * values to the existing decoder's native-serialized view. Physical evidence stays intact.
 */
export function readRootAttributes<Key extends string>(
  root: XmlFileRoot, snapshot: PreviewSnapshot, names: readonly Key[],
): Partial<Record<Key, string>> | undefined {
  const source = root.decoded.content;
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
    if (closing < 0) return undefined;
    offset = closing + end[0].length;
  }
  // The shared decoder may safely rewrite an element name such as toString.
  // Skip the already-validated physical name rather than matching its JS key.
  if (source[offset++] !== '<') return undefined;
  const elementName = /[^ \t\r\n/>]+/y;
  elementName.lastIndex = offset;
  if (!elementName.test(source)) return undefined;
  offset = elementName.lastIndex;
  const keys: Partial<Record<Key, string>> = {};
  const complete = () => {
    if (typeof root.grouped === 'object' && root.grouped !== null) {
      for (const name of names) {
        const value = keys[name];
        if (value !== undefined) (root.grouped as Record<string, unknown>)[`@_${name}`] = value
          .replace(/\t/g, '&#x9;').replace(/\n/g, '&#xA;').replace(/\r/g, '&#xD;').trim();
      }
    }
    return keys;
  };
  const attribute = /([^ \t\r\n=/>]+)[ \t\r\n]*=[ \t\r\n]*(?:"([^"]*)"|'([^']*)')/y;
  while (offset < source.length) {
    snapshot.operation.check(root.path);
    const previous = offset;
    skipSpace();
    if (source[offset] === '>' || source.startsWith('/>', offset)) return complete();
    if (offset === previous) return undefined;
    attribute.lastIndex = offset;
    const match = attribute.exec(source);
    if (!match) return undefined;
    offset = attribute.lastIndex;
    const name = match[1] as Key;
    if (!names.includes(name)) continue;
    if (name in keys) return undefined;
    const literal = match[2] ?? match[3];
    let checked = 0;
    for (const character of literal) {
      if ((checked++ & 1023) === 0) snapshot.operation.check(root.path);
      if (character === '<' || !isXmlCharacter(character.codePointAt(0)!)) return undefined;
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
    if (!valid) return undefined;
  }
  return undefined;
}
