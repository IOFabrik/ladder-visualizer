import type { PreviewSnapshot } from '../../inventory';
import type { XmlFileRoot } from './read-xml-collection';
import type { OrderedXmlNode, XmlNode } from '../../../l5x/read-xml';
import { SaxesParser } from 'saxes';
import { L5X_STRUCTURE_MEMBER_ORDER, L5X_TAG_DATA_VALUE_ORDER } from '../../../l5x/l5x-types';
import { groupedAttribute } from './xml-attributes';

/** Native serialization interprets inline declarations too; retain physical evidence unchanged. */
export function projectInlineValues(root: XmlFileRoot, snapshot: PreviewSnapshot, nativeRootDepth: 3 | 5): void {
  type OrderedValues = Array<{ kind: string; value: XmlNode }>;
  type Target = { grouped?: XmlNode; atomic?: XmlNode; opaque: boolean; preserveSpace?: boolean;
    text: string[]; segments: string[]; raw: string[]; rawText: string[]; mixed?: boolean; markup?: boolean; assign(value: string): void };
  const targets: Target[] = [];
  const visit = (ordered: OrderedXmlNode[], parent: XmlNode | undefined, opaque = false, parentName?: string) => {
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
      const protectedContent = opaque || name === 'EncodedData';
      const metadataFamily = name === 'DataValue' && (parentName === 'Data' || parentName === 'DefaultData')
        || name === 'DataValueMember' && (parentName === 'Structure' || parentName === 'StructureMember');
      const atomic = name === 'DataValue' || name === 'DataValueMember'
        ? grouped ?? (metadataFamily ? atomicValues?.[index]?.value : undefined)
        : undefined;
      targets.push({ grouped, atomic, opaque: protectedContent, text: [], segments: [], raw: [], rawText: [], assign(text) {
        if (Array.isArray(siblings)) siblings[index] = text;
        else if (parent) parent[name] = text;
      } });
      visit(children as OrderedXmlNode[], grouped, protectedContent, name);
    }
  };
  visit(root.decoded.ordered, root.decoded.xml);
  // The file has already passed guarded XML decoding and strict validation.
  // This event-only pass reads native values without another XML tree. It never
  // interprets CDATA or opaque payload text as XML character references.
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
    if (!target?.atomic || target.opaque) return;
    const text = target.rawText.join('').replace(/\r\n?/g, '\n');
    // Native Load drops ordinary whitespace-only nodes, except xml:space.
    if (text && (target.preserveSpace || text.trim())) { target.raw.push(text); target.mixed = true; }
    target.rawText = [];
  };
  const indent = (target: Target, depth: number) => {
    snapshot.operation.chargeGeneratedLines(1, root.path);
    target.raw.push('\n' + '  '.repeat(depth));
  };
  const markup = (target: Target | undefined) => {
    if (!target?.atomic || target.opaque) return;
    flushRaw(target);
    // Save adds indentation only before mixed text/CDATA starts. The two
    // validated attachment routes supply the final logical root depth.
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
  });
  parser.on('text', text => {
    const target = stack[stack.length - 1];
    if (target && !target.opaque) {
      target.text.push(text);
      if (target.atomic) target.rawText.push(text);
    }
  });
  parser.on('cdata', text => {
    const target = stack[stack.length - 1];
    flush(target);
    flushRaw(target);
    if (target?.atomic && !target.opaque) { target.raw.push(text); target.mixed = true; }
  });
  parser.on('comment', () => markup(stack[stack.length - 1]));
  parser.on('processinginstruction', () => { flush(stack[stack.length - 1]); markup(stack[stack.length - 1]); });
  parser.on('closetag', () => {
    const target = stack.pop();
    if (!target || target.opaque) return;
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

/** Reuse validated, untrimmed root attributes for producer identity and ordering rules. */
export function readRootAttributes<Key extends string>(
  root: XmlFileRoot, snapshot: PreviewSnapshot, names: readonly Key[],
): Partial<Record<Key, string>> {
  const keys: Partial<Record<Key, string>> = {};
  for (const name of names) {
    snapshot.operation.check(root.path);
    const value = root.nativeAttributes[name];
    if (value === undefined) continue;
    keys[name] = value;
    // Preserve the producer's selected-root transformation for opaque wildcard
    // descriptors too; generic projection deliberately leaves those untouched.
    if (typeof root.grouped === 'object' && root.grouped !== null) {
      (root.grouped as XmlNode)[`@_${name}`] = groupedAttribute(value);
    }
  }
  return keys;
}
