/** Text or CDATA of one element. The positions enclose the original text, without the CDATA marks. */
export interface XmlText {
  text: string;
  cdata: boolean;
  start: number;
  end: number;
}

export interface XmlElement {
  name: string;
  /** Namespace of the element, or an empty string. */
  uri: string;
  /** Values as XML defines them: references are decoded and white space is normalized. */
  attributes: Record<string, string>;
  /** White space that only separates elements is left out. */
  children: (XmlElement | XmlText)[];
  /** Position of the first character of the opening tag, and the position after the closing tag. */
  start: number;
  end: number;
}

export interface XmlDocument {
  root: XmlElement;
  /** Encoding that the XML declaration names. */
  encoding?: string;
  /** Number of elements. */
  nodes: number;
}

export interface XmlLimits {
  maxNodes: number;
  maxDepth: number;
}

export class XmlError extends Error {
  constructor(
    message: string,
    readonly code: 'INVALID' | 'NODES' | 'DEPTH' | 'DOCTYPE',
    readonly offset: number,
    /** Elements read before the error. */
    readonly nodes: number,
  ) {
    super(message);
    this.name = 'XmlError';
  }
}

// eslint-disable-next-line no-misleading-character-class
const NAME = /[:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD\u{10000}-\u{EFFFF}][-.0-9:A-Z_a-z\u00B7\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u037D\u037F-\u1FFF\u200C-\u200D\u203F-\u2040\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD\u{10000}-\u{EFFFF}]*/uy;
const ATTRIBUTE_VALUE = /[ \t\r\n]*=[ \t\r\n]*(?:"([^"<]*)"|'([^'<]*)')/y;
const SPACE = /[ \t\r\n]*/y;
const NOT_SPACE = /[^ \t\r\n]/;
// With the u flag, the surrogate range matches only unpaired surrogates.
// eslint-disable-next-line no-control-regex
const INVALID_CHARACTER = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uD800-\uDFFF\uFFFE\uFFFF]/u;
const DECLARATION = /^<\?xml[ \t\r\n]+version[ \t\r\n]*=[ \t\r\n]*(?:"1\.0"|'1\.0')(?:[ \t\r\n]+encoding[ \t\r\n]*=[ \t\r\n]*(?:"([A-Za-z][\w.-]*)"|'([A-Za-z][\w.-]*)'))?(?:[ \t\r\n]+standalone[ \t\r\n]*=[ \t\r\n]*(?:"(?:yes|no)"|'(?:yes|no)'))?[ \t\r\n]*\?>/;
const MAX_DECLARATION = 1024;
const ENTITIES = new Map([['amp', '&'], ['lt', '<'], ['gt', '>'], ['quot', '"'], ['apos', "'"]]);
const XML_NAMESPACE = 'http://www.w3.org/XML/1998/namespace';
const XMLNS_NAMESPACE = 'http://www.w3.org/2000/xmlns/';

const hasOwn = (object: object, name: string) => Object.prototype.hasOwnProperty.call(object, name);

/** Whether XML 1.0 allows a character. */
export function isXmlCharacter(point: number): boolean {
  return point === 9 || point === 10 || point === 13 || point >= 0x20 && point <= 0xD7FF
    || point >= 0xE000 && point <= 0xFFFD || point >= 0x10000 && point <= 0x10FFFF;
}

/** Add a property under a name from the file, which can also be a name such as __proto__. */
export function setOwn(object: Record<string, unknown>, name: string, value: unknown): void {
  if (name === '__proto__') Object.defineProperty(object, name, { value, enumerable: true, configurable: true, writable: true });
  else object[name] = value;
}

/**
 * Read one XML 1.0 document with namespaces, in one pass. Document type
 * declarations are refused, so only the five predefined entities exist.
 * `check` runs at regular intervals and can throw to stop the work. When
 * `endAt` accepts an element, reading ends after its opening tag, so the
 * source can also be the first part of a file.
 */
export function parseXml(source: string, limits: XmlLimits, check: () => void = () => {},
  endAt?: (element: XmlElement, depth: number) => boolean): XmlDocument {
  let at = source.charCodeAt(0) === 0xFEFF ? 1 : 0;
  let nodes = 0;
  let root: XmlElement | undefined;
  // Namespaces in scope. An element that declares one gets an object that inherits the outer scope.
  let scope: Record<string, string> = Object.create(null) as Record<string, string>;
  const stack: { element: XmlElement; hasText: boolean; outerScope: Record<string, string> }[] = [];

  const stop = (message: string, offset: number, code: XmlError['code'] = 'INVALID'): never => {
    throw new XmlError(message, code, offset, nodes);
  };
  const readName = (): string => {
    NAME.lastIndex = at;
    const match = NAME.exec(source);
    if (!match) return stop('A name is expected.', at);
    at = NAME.lastIndex;
    return match[0];
  };
  const skipSpace = (): boolean => {
    SPACE.lastIndex = at;
    SPACE.exec(source);
    const moved = SPACE.lastIndex > at;
    at = SPACE.lastIndex;
    return moved;
  };
  const decode = (text: string, offset: number): string => text.includes('&')
    ? text.replace(/&(?:#x([0-9A-Fa-f]+)|#([0-9]+)|(\w+));|&/g, (reference, hex?: string, decimal?: string, entity?: string) => {
      if (entity) return ENTITIES.get(entity) ?? stop(`The entity ${reference} is not defined.`, offset);
      if (!hex && !decimal) return stop('An ampersand is not part of a reference.', offset);
      const point = hex ? parseInt(hex, 16) : parseInt(decimal!, 10);
      return isXmlCharacter(point) ? String.fromCodePoint(point) : stop(`The character ${reference} is not allowed.`, offset);
    })
    : text;
  const namespaceOf = (name: string, offset: number, isAttribute: boolean): string => {
    const colon = name.indexOf(':');
    if (colon < 0) return isAttribute ? '' : scope[''] ?? '';
    if (colon === 0 || colon === name.length - 1 || name.indexOf(':', colon + 1) >= 0) return stop(`The name ${name} is not valid.`, offset);
    const prefix = name.slice(0, colon);
    return prefix === 'xml' ? XML_NAMESPACE : scope[prefix] ?? stop(`The namespace prefix ${prefix} is not declared.`, offset);
  };

  const invalid = source.search(INVALID_CHARACTER);
  if (invalid >= 0) stop('The text contains a character that XML does not allow.', invalid);
  const declaration = DECLARATION.exec(source.slice(at, at + MAX_DECLARATION));
  if (declaration) at += declaration[0].length;
  const encoding = declaration?.[1] ?? declaration?.[2];

  while (at < source.length) {
    const parent = stack[stack.length - 1];
    const tag = source.indexOf('<', at);
    const textEnd = tag < 0 ? source.length : tag;
    if (textEnd > at) {
      const raw = source.slice(at, textEnd);
      const blank = !NOT_SPACE.test(raw);
      const next = source[textEnd + 1];
      if (!parent) {
        if (!blank) stop('Text is outside the root element.', at);
      } else if (!blank || parent.hasText || next === '!' || next === '?' || next === '/' && !parent.element.children.length) {
        const end = raw.indexOf(']]>');
        if (end >= 0) stop('The characters ]]> are not allowed in text.', at + end);
        const text = decode(raw.includes('\r') ? raw.replace(/\r\n?/g, '\n') : raw, at);
        parent.element.children.push({ text, cdata: false, start: at, end: textEnd });
        parent.hasText = true;
      }
      at = textEnd;
      if (tag < 0) break;
    }

    const start = at;
    const mark = source.charCodeAt(at + 1);
    if (mark === 0x21) { // <!
      if (source.startsWith('<!--', at)) {
        const end = source.indexOf('--', at + 4);
        if (end < 0 || source[end + 2] !== '>') stop('A comment is not closed correctly.', at);
        at = end + 3;
      } else if (source.startsWith('<![CDATA[', at)) {
        const end = source.indexOf(']]>', at + 9);
        if (!parent || end < 0) return stop('A CDATA section is not closed or is outside the root element.', at);
        const raw = source.slice(at + 9, end);
        parent.element.children.push({ text: raw.includes('\r') ? raw.replace(/\r\n?/g, '\n') : raw, cdata: true, start: at + 9, end });
        parent.hasText = true;
        at = end + 3;
      } else if (/^<!DOCTYPE/i.test(source.slice(at, at + 9))) {
        stop('Document type declarations are not allowed.', at, 'DOCTYPE');
      } else stop('This markup is not valid.', at);
      continue;
    }
    if (mark === 0x3F) { // <?
      at += 2;
      const target = readName();
      if (target.toLowerCase() === 'xml') stop('The XML declaration is not valid or is not at the start of the file.', start);
      const end = source.indexOf('?>', at);
      if (end < 0 || target.includes(':') || end > at && NOT_SPACE.test(source[at])) stop('A processing instruction is not valid.', start);
      at = end + 2;
      continue;
    }
    if (mark === 0x2F) { // </
      at += 2;
      const name = readName();
      skipSpace();
      if (source[at] !== '>') stop('A closing tag is not valid.', at);
      at++;
      const closing = stack.pop();
      if (!closing || closing.element.name !== name) return stop(`The closing tag ${name} does not match its opening tag.`, start);
      closing.element.end = at;
      // A list that grows by push has room for 16 more items. The copy drops that room.
      closing.element.children = closing.element.children.slice();
      scope = closing.outerScope;
      continue;
    }

    at++;
    if ((nodes & 0xFF) === 0) check();
    if (nodes >= limits.maxNodes) stop('There are too many elements.', start, 'NODES');
    if (stack.length >= limits.maxDepth) stop('The elements are nested too deeply.', start, 'DEPTH');
    if (!parent && root) stop('There is more than one root element.', start);
    nodes++;
    const name = readName();
    const attributes: Record<string, string> = {};
    const outerScope = scope;
    let prefixed: string[] | undefined;
    for (;;) {
      const spaced = skipSpace();
      const next = source.charCodeAt(at);
      if (next === 0x3E || next === 0x2F) break;
      const offset = at;
      const key = readName();
      if (!spaced) stop('White space is missing before an attribute.', offset);
      ATTRIBUTE_VALUE.lastIndex = at;
      const match = ATTRIBUTE_VALUE.exec(source);
      if (!match) return stop(`The attribute ${key} has no valid value.`, offset);
      at = ATTRIBUTE_VALUE.lastIndex;
      if (hasOwn(attributes, key)) stop(`The attribute ${key} is repeated.`, offset);
      const raw = match[1] ?? match[2];
      const value = decode(/[\t\r\n]/.test(raw) ? raw.replace(/\r\n|[\t\r\n]/g, ' ') : raw, offset);
      setOwn(attributes, key, value);
      if (key === 'xmlns' || key.startsWith('xmlns:')) {
        const prefix = key.slice(6);
        if (key !== 'xmlns' && (!value || !prefix || prefix.includes(':')) || prefix === 'xmlns' || value === XMLNS_NAMESPACE
          || (prefix === 'xml') !== (value === XML_NAMESPACE)) stop(`The namespace declaration ${key} is not valid.`, offset);
        if (scope === outerScope) scope = Object.create(outerScope) as Record<string, string>;
        scope[prefix] = value;
      } else if (key.includes(':')) (prefixed ??= []).push(key);
    }
    const selfClosing = source[at] === '/';
    if (selfClosing && source[at + 1] !== '>') stop('A tag is not closed correctly.', at);
    at += selfClosing ? 2 : 1;
    if (prefixed) {
      const names = new Set<string>();
      for (const key of prefixed) names.add(`{${namespaceOf(key, start, true)}}${key.slice(key.indexOf(':') + 1)}`);
      if (names.size !== prefixed.length) stop('An attribute is repeated under another namespace prefix.', start);
    }
    const element: XmlElement = { name, uri: namespaceOf(name, start, false), attributes, children: [], start, end: at };
    if (parent) parent.element.children.push(element);
    else root = element;
    if (endAt?.(element, stack.length)) return { root: root!, encoding, nodes };
    if (selfClosing) scope = outerScope;
    else stack.push({ element, hasText: false, outerScope });
  }
  if (stack.length) stop(`The element ${stack[stack.length - 1].element.name} is not closed.`, source.length);
  return { root: root ?? stop('There is no root element.', source.length), encoding, nodes };
}

/** Every element from `root` down, in the order of the file. */
export function* xmlElements(root: XmlElement): Generator<XmlElement> {
  yield root;
  for (const child of root.children) if ('name' in child) yield* xmlElements(child);
}
