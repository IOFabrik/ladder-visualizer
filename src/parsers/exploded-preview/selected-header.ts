import { SaxesParser } from 'saxes';
import type { DecodedXml, XmlNode } from '../l5x/read-xml';
import type { PreviewOperation } from './operation';
import { groupedAttribute } from './v2/shared/read-root-attributes';

/** Compare the index and selected header using XML attribute semantics, while keeping source evidence unchanged. */
export function projectSelectedHeader(
  decoded: DecodedXml, node: XmlNode, elementPath: string | undefined, expected: Readonly<Record<string, string>>,
  operation: PreviewOperation, filePath: string,
): boolean {
  const position = decoded.sourceElements.findIndex(element => element.sourcePath === elementPath);
  if (position < 0) return false;
  const found = Symbol('selected header found');
  let current = 0;
  let attributes: Record<string, string> | undefined;
  const parser = new SaxesParser({ xmlns: true });
  parser.on('opentag', tag => {
    operation.check(filePath);
    if (current++ !== position) return;
    attributes = Object.fromEntries(Object.values(tag.attributes).filter(attribute => !attribute.uri)
      .map(attribute => [attribute.local, groupedAttribute(attribute.value)]));
    throw found;
  });
  try {
    for (let offset = 0; offset < decoded.content.length; offset += 8192) {
      operation.check(filePath);
      parser.write(decoded.content.slice(offset, offset + 8192));
    }
    parser.close();
  } catch (error) {
    if (error !== found) throw error;
  }
  if (!attributes || Object.entries(expected).some(([name, value]) => attributes![name] !== value)) return false;
  for (const [name, value] of Object.entries(attributes)) node[`@_${name}`] = value;
  return true;
}
