import type { PreviewSnapshot } from '../../inventory';
import type { XmlFileRoot } from './read-xml-collection';
import type { OrderedXmlNode, XmlNode } from '../../../l5x/read-xml';
import { SaxesParser } from 'saxes';
import { L5X_SOURCE_ATTRIBUTES, L5X_STRUCTURE_MEMBER_ORDER, L5X_TAG_DATA_VALUE_ORDER } from '../../../l5x/l5x-types';

const predefinedEntities: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'" };
const isXmlCharacter = (point: number) => point === 9 || point === 10 || point === 13
  || point >= 0x20 && point <= 0xd7ff || point >= 0xe000 && point <= 0xfffd
  || point >= 0x10000 && point <= 0x10ffff;
const serializedAttribute = (value: string) => value.replace(/\t/g, '&#x9;').replace(/\n/g, '&#xA;').replace(/\r/g, '&#xD;');
export const groupedAttribute = (value: string) => serializedAttribute(value).trim();

/** Project the native load/save values for one physical file before attachment. */
export function projectInlineValues(root: XmlFileRoot, snapshot: Pick<PreviewSnapshot, 'operation'>, nativeRootDepth: 0 | 3 | 5): void {
  type OrderedValues = Array<{ kind: string; value: XmlNode }>;
  type Target = { grouped?: XmlNode; atomic?: XmlNode; attributes: Record<string, string>; preserveSpace?: boolean;
    text: string[]; segments: string[]; raw: string[]; rawText: string[]; mixed?: boolean; markup?: boolean; assign(value: string): void };
  const targets: Target[] = [];
  const visit = (ordered: OrderedXmlNode[], parent: XmlNode | undefined, parentName?: string) => {
    const counts = new Map<string, number>();
    const metadata = parent as (XmlNode & { [L5X_TAG_DATA_VALUE_ORDER]?: OrderedValues; [L5X_STRUCTURE_MEMBER_ORDER]?: OrderedValues }) | undefined;
    const atomicValues = (metadata?.[L5X_TAG_DATA_VALUE_ORDER] ?? metadata?.[L5X_STRUCTURE_MEMBER_ORDER])?.filter(item => {
      snapshot.operation.check(root.path);
      return item.kind === 'atomic';
    });
    for (const node of ordered) {
      snapshot.operation.check(root.path);
      const element = Object.entries(node).find(([name, value]) => name !== ':@' && !name.startsWith('#') && !name.startsWith('?') && Array.isArray(value));
      if (!element) continue;
      const [name, children] = element, index = counts.get(name) ?? 0;
      counts.set(name, index + 1);
      const siblings = parent?.[name], value = Array.isArray(siblings) ? siblings[index] : siblings;
      const grouped = typeof value === 'object' && value !== null && !Array.isArray(value) ? value as XmlNode : undefined;
      const metadataFamily = name === 'DataValue' && (parentName === 'Data' || parentName === 'DefaultData')
        || name === 'DataValueMember' && (parentName === 'Structure' || parentName === 'StructureMember');
      const atomic = name === 'DataValue' || name === 'DataValueMember'
        ? grouped ?? (metadataFamily ? atomicValues?.[index]?.value : undefined)
        : undefined;
      const attributes = (grouped as { [L5X_SOURCE_ATTRIBUTES]?: Record<string, string> } | undefined)?.[L5X_SOURCE_ATTRIBUTES] ?? {};
      // Physical ordered values stay visible; semantic consumers use this private
      // serialized-native view, shared with grouped configuration metadata.
      if (node[':@']) Object.defineProperty(node[':@'], L5X_SOURCE_ATTRIBUTES, { value: attributes });
      targets.push({ grouped, atomic, attributes, text: [], segments: [], raw: [], rawText: [], assign(text) {
        if (Array.isArray(siblings)) siblings[index] = text;
        else if (parent) parent[name] = text;
      } });
      visit(children as OrderedXmlNode[], grouped, name);
    }
  };
  visit(root.decoded.ordered, root.decoded.xml);
  // The file has already passed guarded XML decoding and strict validation.
  // This event-only pass reads native values without another XML tree. It never
  // interprets CDATA text as XML character references. Original opaque captures
  // live separately in decoded.encodedData and remain unchanged.
  let index = 0;
  const stack: Target[] = [];
  const flush = (target: Target | undefined) => {
    if (!target?.text.length) return;
    // The existing grouped decoder trims each ordinary-text segment at actual
    // element/CDATA boundaries, independently of streaming chunk boundaries.
    const text = target.text.join('').replace(/\r\n?/g, '\n');
    target.segments.push(text.trim());
    target.text = [];
  };
  const flushRaw = (target: Target | undefined) => {
    if (!target?.atomic) return;
    const text = target.rawText.join('').replace(/\r\n?/g, '\n');
    // Native Load drops only XML whitespace (space/tab/CR/LF), except xml:space.
    if (text && (target.preserveSpace || /[^ \t\r\n]/.test(text))) { target.raw.push(text); target.mixed = true; }
    target.rawText = [];
  };
  const indent = (target: Target, depth: number) => {
    snapshot.operation.chargeGeneratedLines(1, root.path);
    target.raw.push('\n' + '  '.repeat(depth));
  };
  const markup = (target: Target | undefined) => {
    if (!target?.atomic) return;
    flushRaw(target);
    // Save adds indentation only before mixed text/CDATA starts. Each
    // validated attachment route supplies the final logical root depth.
    if (!target.mixed && !target.preserveSpace) indent(target, nativeRootDepth + stack.length);
    target.markup = true;
  };
  const parser = new SaxesParser({ xmlns: true });
  parser.on('opentag', tag => {
    snapshot.operation.check(root.path);
    const parent = stack[stack.length - 1];
    flush(parent);
    markup(parent);
    const target = targets[index++];
    const space = tag.attributes['xml:space']?.value;
    target.preserveSpace = space === undefined ? parent?.preserveSpace : space === 'preserve';
    stack.push(target);
    if (!target) return;
    for (const attribute of Object.values(tag.attributes)) {
      snapshot.operation.check(root.path);
      target.attributes[attribute.name] = serializedAttribute(attribute.value);
      const key = `@_${attribute.name}`;
      if (target.grouped && Object.prototype.hasOwnProperty.call(target.grouped, key)) target.grouped[key] = groupedAttribute(attribute.value);
    }
  });
  parser.on('text', text => {
    const target = stack[stack.length - 1];
    if (target) {
      target.text.push(text);
      if (target.atomic) target.rawText.push(text);
    }
  });
  parser.on('cdata', text => {
    const target = stack[stack.length - 1];
    flush(target);
    flushRaw(target);
    if (target?.atomic) { target.raw.push(text); target.mixed = true; }
  });
  parser.on('comment', () => markup(stack[stack.length - 1]));
  parser.on('processinginstruction', () => { flush(stack[stack.length - 1]); markup(stack[stack.length - 1]); });
  parser.on('closetag', () => {
    const target = stack.pop();
    if (!target) return;
    snapshot.operation.check(root.path);
    flush(target);
    flushRaw(target);
    if (target.atomic && target.markup && !target.mixed && !target.preserveSpace) indent(target, nativeRootDepth + stack.length);
    if (target.segments.length) {
      const text = target.segments.join('');
      if (!target.grouped) target.assign(text);
      else if (Object.prototype.hasOwnProperty.call(target.grouped, '#text')) {
        if (text || target.preserveSpace) target.grouped['#text'] = text;
        else delete target.grouped['#text'];
      }
    }
    // Atomic decorated metadata deliberately retains untrimmed concatenated
    // text/CDATA, including when its object is separate from a primary scalar.
    const raw = target.raw.join('').replace(/\r\n?/g, '\n');
    if (target.atomic) {
      if (raw.length) target.atomic['#text'] = raw;
      else delete target.atomic['#text'];
    }
  });
  for (let offset = 0; offset < root.decoded.content.length; offset += 8192) {
    snapshot.operation.check(root.path);
    parser.write(root.decoded.content.slice(offset, offset + 8192));
  }
  parser.close();
}

/**
 * Interpret selected physical root attributes once and project only their grouped
 * values to the existing decoder's native-serialized view. Physical evidence stays intact.
 */
export function readRootAttributes<Key extends string>(
  root: XmlFileRoot, snapshot: Pick<PreviewSnapshot, 'operation'>, names: readonly Key[],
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
        if (value !== undefined) (root.grouped as Record<string, unknown>)[`@_${name}`] = groupedAttribute(value);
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
