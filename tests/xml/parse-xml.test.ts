import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SaxesParser } from 'saxes';
import { describe, expect, it } from 'vitest';
import { parseXml, XmlError, type XmlElement } from '../../src/xml/parse-xml';

const limits = { maxNodes: 1_000_000, maxDepth: 200 };
const read = (source: string) => parseXml(source, limits).root;
const failure = (source: string, bounds = limits) => {
  try { parseXml(source, bounds); } catch (error) { return error as XmlError; }
  return undefined;
};

type Tree = { name: string; uri: string; attributes: Record<string, string>; children: (Tree | string)[] };
const addText = (children: Tree['children'], text: string) => {
  if (!text) return;
  if (typeof children.at(-1) === 'string') children[children.length - 1] += text;
  else children.push(text);
};
/** White space between elements is the one thing that the reader may leave out. */
const withoutFormatting = (node: Tree): Tree => ({ ...node, children: node.children.some(child => typeof child !== 'string')
  ? node.children.flatMap(child => typeof child !== 'string' ? [withoutFormatting(child)] : /[^ \t\r\n]/.test(child) ? [child] : [])
  : node.children });

function reference(source: string): Tree {
  const parser = new SaxesParser({ xmlns: true });
  const stack: Tree[] = [];
  let root: Tree | undefined;
  parser.on('error', error => { throw error; });
  parser.on('doctype', () => { throw new Error('Document type'); });
  parser.on('opentag', tag => {
    const node: Tree = { name: tag.name, uri: tag.uri,
      attributes: Object.fromEntries(Object.values(tag.attributes).map(attribute => [attribute.name, attribute.value])), children: [] };
    if (stack.length) stack.at(-1)!.children.push(node);
    else root = node;
    stack.push(node);
  });
  parser.on('closetag', () => { stack.pop(); });
  parser.on('text', text => { if (stack.length) addText(stack.at(-1)!.children, text); });
  parser.on('cdata', text => addText(stack.at(-1)!.children, text));
  parser.write(source).close();
  return withoutFormatting(root!);
}
function tree({ name, uri, attributes, children }: XmlElement): Tree {
  const result: Tree = { name, uri, attributes: { ...attributes }, children: [] };
  for (const child of children) {
    if ('text' in child) addText(result.children, child.text);
    else result.children.push(tree(child));
  }
  return result;
}
const outcome = (parse: () => Tree) => { try { return JSON.stringify(parse()); } catch { return 'rejected'; } };
const files = (folder: string): string[] => readdirSync(folder, { withFileTypes: true }).flatMap(entry =>
  entry.isDirectory() ? files(join(folder, entry.name)) : /\.(l5x|xml)$/i.test(entry.name) ? [join(folder, entry.name)] : []);
const sources = [join(__dirname, '../fixtures'), join(__dirname, '../../examples')].flatMap(files)
  .map(path => ({ path, source: readFileSync(path, 'utf8') }));

describe('the XML reader compared with saxes', () => {
  it('gives the same result for every sample file', () => {
    expect(sources.length).toBeGreaterThan(100);
    for (const { path, source } of sources) {
      expect(outcome(() => withoutFormatting(tree(read(source)))) === outcome(() => reference(source)), path).toBe(true);
    }
  });

  it('accepts and rejects the same damaged files', () => {
    let state = 7;
    const random = (limit: number) => {
      state = Math.imul(state ^ (state >>> 15), 0x2C1B3C6D) + 0x6D2B79F5 | 0;
      return (state >>> 8) % limit;
    };
    const parts = ['<', '>', '&', ';', '"', "'", '/', '=', ' ', ']]>', '<![CDATA[', '-->', '<!--', '&#65;', '&#0;', '&#xD800;', '&x;', '&amp;',
      'a:', 'xmlns="u"', ' xmlns:a="u"', ' xmlns:xml="u"', ' a:b="1"', '<?pi x?>', '\r\n', '\t', ':', '<a/>', '\u0001', '\uFFFF', '\uFEFF',
      '\u{1F600}', '<?xml version="1.0"?>', '<!DOCTYPE a>'];
    const small = sources.map(({ source }) => source).filter(source => source.length < 6000);
    let rejected = 0;
    for (let count = 0; count < 4000; count++) {
      const source = small[random(small.length)], at = random(source.length);
      const damaged = source.slice(0, at) + (random(4) ? parts[random(parts.length)] : '') + source.slice(at + (random(3) ? 0 : random(6)));
      const expected = outcome(() => reference(damaged));
      if (expected === 'rejected') rejected++;
      expect({ damaged, result: outcome(() => withoutFormatting(tree(read(damaged)))) }).toEqual({ damaged, result: expected });
    }
    expect(rejected).toBeGreaterThan(1000);
    expect(rejected).toBeLessThan(3900);
  });
});

describe('the XML reader', () => {
  it('records the positions of elements and text in the original source', () => {
    const source = '\uFEFF<?xml version="1.0" encoding="UTF-8"?>\r\n<A Note=">">\r\n  <B>1 &lt; 2\r\n<![CDATA[<C>\r\n]]></B><D/>\r\n</A>';
    const { root, encoding } = parseXml(source, limits);
    const [b, d] = root.children as XmlElement[];
    expect(encoding).toBe('UTF-8');
    expect(source.slice(root.start, root.end)).toBe(source.slice(source.indexOf('<A')));
    expect(source.slice(b.start, b.end)).toBe('<B>1 &lt; 2\r\n<![CDATA[<C>\r\n]]></B>');
    expect(source.slice(d.start, d.end)).toBe('<D/>');
    expect(b.children).toMatchObject([{ text: '1 < 2\n', cdata: false }, { text: '<C>\n', cdata: true }]);
    expect(b.children.map(({ start, end }) => source.slice(start, end))).toEqual(['1 &lt; 2\r\n', '<C>\r\n']);
  });

  it('keeps the white space of a text that consists of several parts', () => {
    const text = (source: string) => read(source).children.map(child => 'text' in child ? child.text : child.name).join('|');
    expect(text("<A>\n<![CDATA['B']]>\n</A>")).toBe("\n|'B'|\n");
    expect(text('<A> <!-- note --> </A>')).toBe(' | ');
    expect(text('<A> </A>')).toBe(' ');
    expect(text('<A>\n  <B/>\n  <C/>\n</A>')).toBe('B|C');
  });

  it('decodes references once and normalizes white space in attributes first', () => {
    expect(read('<A V="a\tb\r\nc&#10;d&amp;#65;&#x41;"/>').attributes).toEqual({ V: 'a b c\nd&#65;A' });
  });

  it('keeps names that JavaScript objects also use', () => {
    const { attributes } = read('<__proto__ __proto__="1" constructor="2" toString="3"/>');
    expect(Object.entries(attributes)).toEqual([['__proto__', '1'], ['constructor', '2'], ['toString', '3']]);
    expect(failure('<A __proto__="1" __proto__="2"/>')?.code).toBe('INVALID');
  });

  it('gives an element the namespace that is in scope', () => {
    const root = read('<A xmlns="u" xmlns:p="v"><p:B xmlns:p="w"><p:C/></p:B><p:D/><E xmlns=""/></A>');
    const [b, d, e] = root.children as XmlElement[];
    expect([root, b, b.children[0] as XmlElement, d, e].map(element => element.uri)).toEqual(['u', 'w', 'w', 'v', '']);
  });

  it.each([
    ['an attribute without a value', '<A Keep/>', 3], ['an unknown entity', '<A>&unknown;</A>', 3], ['a zero character', '<A V="&#0;"/>', 3],
    ['an unpaired surrogate', '<A>\uD800</A>', 3], ['a repeated attribute', '<A B="1" B="2"/>', 9],
    ['one attribute under two prefixes', '<A xmlns:p="u" xmlns:q="u" p:B="1" q:B="2"/>', 0], ['an undeclared prefix', '<p:A/>', 0],
    ['a wrong closing tag', '<A><B></A>', 6], ['a second root', '<A/><B/>', 4], ['a declaration that is not at the start', ' <?xml version="1.0"?><A/>', 1],
    ['an element that is not closed', '<A><B/>', 7], ['no element', '', 0],
  ])('rejects %s and names its position', (_label, source, offset) => {
    expect(failure(source)).toMatchObject({ name: 'XmlError', code: 'INVALID', offset });
  });

  it('stops at the limits and at a document type declaration', () => {
    expect(failure('<A><B/><C/></A>', { maxNodes: 2, maxDepth: 9 })).toMatchObject({ code: 'NODES', offset: 7, nodes: 2 });
    expect(failure('<A><B><C/></B></A>', { maxNodes: 9, maxDepth: 2 })).toMatchObject({ code: 'DEPTH', offset: 6 });
    expect(failure('<!DOCTYPE A [<!ENTITY a "b">]><A/>')).toMatchObject({ code: 'DOCTYPE', offset: 0 });
  });

  // A reader that rescans its input would need minutes for these.
  it.each([
    ['unclosed CDATA sections', '<A>' + '<![CDATA['.repeat(300_000)],
    ['unclosed comments', '<A>' + '<!--'.repeat(600_000)], ['ampersands', '<A>' + '&'.repeat(2_000_000) + '</A>'],
    ['opening brackets', '<'.repeat(2_000_000)], ['closing brackets', '<A>' + ']]'.repeat(1_000_000) + '</A>'],
    ['attributes', `<A ${Array.from({ length: 150_000 }, (_, index) => `a${index}="1"`).join(' ')}/>`],
    ['namespace declarations', `<A ${Array.from({ length: 100_000 }, (_, index) => `xmlns:a${index}="u${index}"`).join(' ')}/>`],
    ['spaces in a tag', '<A' + ' '.repeat(2_000_000) + '/>'], ['an unclosed attribute value', '<A b="' + 'x'.repeat(2_000_000)],
    ['quotes', '<A ' + 'b="'.repeat(600_000)],
  ])('reads or refuses 2 MB of %s in linear time', (_label, source) => {
    const started = performance.now();
    failure(source);
    expect(performance.now() - started).toBeLessThan(2500);
  });
});
