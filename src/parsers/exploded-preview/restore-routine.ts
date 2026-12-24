import { isXmlCharacter, type XmlElement } from '../../xml/parse-xml';
import type { PreviewOperation } from './operation';

const childElements = (element: XmlElement, name: string) => element.children.filter((child): child is XmlElement =>
  'name' in child && child.name === name && child.uri === '');
const newElement = (name: string, attributes: Record<string, string>, children: XmlElement['children']): XmlElement =>
  ({ name, uri: '', attributes, children, start: 0, end: 0 });

/** The export leaves the rung numbers out. They are the positions in each body. */
export function numberRungs(routine: XmlElement): void {
  for (const body of childElements(routine, 'RLLContent')) {
    childElements(body, 'Rung').forEach((rung, number) => {
      rung.attributes = { Number: String(number), ...rung.attributes };
      rung.attributes.Number = String(number);
    });
  }
}

/** Put the lines of one text file back into the body of its edit variant, and return the original text. */
export function restoreStructuredText(routine: XmlElement, bytes: Uint8Array, variant: string | undefined,
  path: string, operation: PreviewOperation, fail: (code: string, path: string, message: string) => void): string | undefined {
  const bodies = childElements(routine, 'STContent').filter(body => body.attributes.OnlineEditType === variant);
  if (bodies.length > 1) {
    fail('AMBIGUOUS_PREVIEW_ST_BODY', path, 'The routine has multiple matching STContent edit bodies.');
    return;
  }
  let body: XmlElement | undefined = bodies[0];
  if (body && childElements(body, 'Line').length) {
    fail('CONFLICTING_PREVIEW_ST_LINES', path, 'A detached ST body and its sidecar cannot both provide Line elements.');
    return;
  }
  let sourceText: string;
  try { sourceText = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes); }
  catch { fail('INVALID_PREVIEW_ST_ENCODING', path, 'Structured-text sidecars require valid UTF-8.'); return; }
  const text = sourceText.startsWith('\uFEFF') ? sourceText.slice(1) : sourceText;
  let lineCount = 1;
  // Count the lines before the text is split.
  for (let offset = 0; offset < text.length; offset++) {
    if ((offset & 1023) === 0) operation.check(path);
    const point = text.codePointAt(offset)!;
    if (!isXmlCharacter(point)) {
      fail('INVALID_PREVIEW_ST_TEXT', path, 'Structured text contains a character that cannot be represented in XML 1.0.');
      return;
    }
    if (point === 10) lineCount++;
    if (point > 0xffff) offset++;
  }
  operation.chargeGeneratedLines(lineCount + (body ? 0 : 1), path);
  if (!body) routine.children.push(body = newElement('STContent', variant === undefined ? {} : { OnlineEditType: variant }, []));
  // A single CR stays inside its line. XML reads it as a line feed.
  for (const [number, line] of text.split(/\r\n|\n/).entries()) {
    body.children.push(newElement('Line', { Number: String(number) }, [{ text: line.replace(/\r/g, '\n'), cdata: true, start: 0, end: 0 }]));
  }
  return sourceText;
}
