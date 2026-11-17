import type { OrderedXmlNode, XmlNode } from '../../../../l5x/read-xml';
import type { PreviewSnapshot } from '../../../inventory';
import type { PreviewLayoutEntry } from '../../layout';
import { groupedAttribute } from '../read-root-attributes';
import { compareProducerNames, type XmlAssemblyState, type XmlFileRoot } from '../read-xml-collection';

const object = (value: unknown): value is XmlNode => !!value && typeof value === 'object' && !Array.isArray(value);
const values = (value: unknown): unknown[] => value === undefined ? [] : Array.isArray(value) ? value : [value];
const attributesLast = (node: XmlNode) => {
  const attributes = Object.entries(node).filter(([key]) => key.startsWith('@_'));
  for (const [key] of attributes) delete node[key];
  for (const [key, value] of attributes) node[key] = value;
};
const xmlCharacter = (point: number) => point === 9 || point === 10 || point === 13 || point >= 0x20 && point <= 0xd7ff
  || point >= 0xe000 && point <= 0xfffd || point >= 0x10000 && point <= 0x10ffff;

/** Restore only the detached routine roots belonging to this physical owner. */
export function restoreStructuredText(
  snapshot: PreviewSnapshot, roots: readonly XmlFileRoot[], entries: readonly PreviewLayoutEntry[], state: XmlAssemblyState,
): ReadonlySet<XmlFileRoot> {
  const unavailable = new Set<XmlFileRoot>();
  const fail = (code: string, path: string, message: string) => state.diagnostics.push({ code, path, message });
  const reject = (root: XmlFileRoot) => {
    if (unavailable.has(root)) return;
    unavailable.add(root);
    fail('UNAVAILABLE_PREVIEW_ST_ROUTINE', root.path, 'A required structured-text sidecar is unavailable or ambiguous. Use Raw to inspect the original files.');
  };
  const routines = roots.filter(root => root.name.split(':').pop() === 'Routine' && object(root.grouped));
  const selected = new Map<XmlFileRoot, Map<string | undefined, string>>();
  for (const entry of entries) {
    snapshot.operation.check(entry.path);
    const parts = entry.path.slice(entry.path.lastIndexOf('/') + 1, -3).split('.');
    const name = parts[0], variant = parts.length > 1 ? parts[1] : undefined;
    const matching = routines.filter(root => {
      const nativeName = state.origins.get(root.ordered)!.native.attributes.Name;
      return nativeName !== undefined && nativeName !== '' && compareProducerNames(nativeName, name) === 0;
    });
    if (matching.length !== 1) {
      fail(matching.length ? 'AMBIGUOUS_PREVIEW_ST_ROUTINE' : 'MISSING_PREVIEW_ST_ROUTINE', entry.path,
        'A structured-text sidecar requires one semantic routine descriptor in its physical owner directory.');
      for (const root of matching) reject(root);
      continue;
    }
    const root = matching[0], previous = selected.get(root) ?? new Map<string | undefined, string>();
    if (previous.has(variant)) {
      fail('AMBIGUOUS_PREVIEW_ST_SIDECAR', entry.path, 'Multiple sidecar filenames select the same routine and edit variant.');
      reject(root);
      continue;
    }
    previous.set(variant, entry.path); selected.set(root, previous);
    if (restoreStructuredTextBody(snapshot, root, entry.path, state, variant) === undefined) reject(root);
  }
  for (const root of unavailable) for (const path of selected.get(root)?.values() ?? []) {
    state.sidecars?.delete(path);
    if (!state.diagnostics.some(issue => issue.path === path)) fail('UNAVAILABLE_PREVIEW_ST_ROUTINE', path,
      'The owning routine could not reconstruct all required structured-text bodies. Use Raw to inspect this sidecar.');
  }
  return unavailable;
}

/** Attach one already-paired sidecar and return its original decoded text. */
export function restoreStructuredTextBody(
  snapshot: Pick<PreviewSnapshot, 'operation' | 'readRaw'>, root: XmlFileRoot, path: string,
  state: XmlAssemblyState, variant?: string,
): string | undefined {
  const fail = (code: string, message: string) => state.diagnostics.push({ code, path, message });
  const groupedRoot = root.grouped as XmlNode, orderedRoot = root.ordered[root.name] as OrderedXmlNode[];
  const groupedBodies = values(groupedRoot.STContent);
  let index = 0;
  const bodies: Array<{ ordered: OrderedXmlNode; grouped: unknown; index: number }> = [];
  for (const node of orderedRoot) {
    snapshot.operation.check(path);
    if (!Array.isArray(node.STContent)) continue;
    const current = index++, origin = state.origins.get(node), generated = state.textOrigins?.get(node);
    if ((!origin || origin.native.namespace === '') && (origin ? origin.native.attributes.OnlineEditType : generated?.onlineEditType) === variant)
      bodies.push({ ordered: node, grouped: groupedBodies[current], index: current });
  }
  if (bodies.length > 1) {
    fail('AMBIGUOUS_PREVIEW_ST_BODY', 'The routine has multiple matching STContent edit bodies.');
    return;
  }
  const body = bodies[0];
  if (body && (body.ordered.STContent as OrderedXmlNode[]).some(node => Array.isArray(node.Line)
    && state.origins.get(node)!.native.namespace === '')) {
    fail('CONFLICTING_PREVIEW_ST_LINES', 'A detached ST body and its sidecar cannot both provide Line elements.');
    return;
  }
  const bytes = snapshot.readRaw(path);
  if (!bytes) {
    fail('UNREADABLE_PREVIEW_ST', 'The structured-text sidecar could not be read.');
    return;
  }
  let text: string;
  try { text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes); }
  catch { fail('INVALID_PREVIEW_ST_ENCODING', 'Structured-text sidecars require valid UTF-8.'); return; }
  const sourceText = text;
  if (text.startsWith('\uFEFF')) text = text.slice(1);
  let segments = 1, valid = true;
  // One CDATA section per physical line, plus native splits at literal ]]>,
  // bounds line and segment work before any split arrays or nodes exist.
  for (let offset = 0; offset < text.length; offset++) {
    if ((offset & 1023) === 0) snapshot.operation.check(path);
    const point = text.codePointAt(offset)!;
    if (!xmlCharacter(point)) { valid = false; break; }
    if (point === 10 || point === 93 && text[offset + 1] === ']' && text[offset + 2] === '>') segments++;
    if (point > 0xffff) offset++;
  }
  if (!valid) { fail('INVALID_PREVIEW_ST_TEXT', 'Structured text contains a character that cannot be represented in XML 1.0.'); return; }
  snapshot.operation.chargeGeneratedLines(segments + (body ? 0 : 1), path);
  const lines = text.split(/\r\n|\n/);
  const groupedBody = object(body?.grouped) ? body.grouped : body?.grouped === undefined || body.grouped === ''
    ? {} : { '#text': body.grouped };
  let orderedBody = body?.ordered;
  if (body) {
    if (Array.isArray(groupedRoot.STContent)) groupedRoot.STContent[body.index] = groupedBody;
    else groupedRoot.STContent = groupedBody;
  } else {
    const attributes: XmlNode = variant === undefined ? {} : { '@_OnlineEditType': variant };
    if (state.origins.get(root.ordered)!.sourceElement.attributes.xmlns) attributes['@_xmlns'] = '';
    if (variant !== undefined) groupedBody['@_OnlineEditType'] = groupedAttribute(variant);
    if ('@_xmlns' in attributes) groupedBody['@_xmlns'] = '';
    orderedBody = { STContent: [], ...(Object.keys(attributes).length ? { ':@': attributes } : {}) };
    const existing = groupedRoot.STContent;
    if (existing === undefined) groupedRoot.STContent = groupedBody;
    else if (Array.isArray(existing)) existing.push(groupedBody);
    else groupedRoot.STContent = [existing, groupedBody];
    attributesLast(groupedRoot);
    orderedRoot.push(orderedBody);
    (state.textOrigins ??= new Map()).set(orderedBody, { kind: 'structured-text', path,
      ...(variant !== undefined ? { onlineEditType: variant, derivedAttributes: ['OnlineEditType'] } : {}) });
  }
  const groupedLines: XmlNode[] = [];
  for (let number = 0; number < lines.length; number++) {
    snapshot.operation.check(path);
    // A lone CR stays inside one physical line, but native XML serialization
    // normalizes it to LF in the supported logical text.
    const logical = lines[number].replace(/\r/g, '\n');
    const parts: string[] = [];
    let start = 0, boundary = logical.indexOf(']]>');
    while (boundary >= 0) {
      snapshot.operation.check(path);
      parts.push(logical.slice(start, boundary + 2));
      start = boundary + 2;
      boundary = logical.indexOf(']]>', start);
    }
    parts.push(logical.slice(start));
    groupedLines.push({ '#cdata': parts.length === 1 ? parts[0] : parts, '@_Number': String(number) });
    const node = { Line: parts.map(part => ({ '#cdata': [{ '#text': part }] })), ':@': { '@_Number': String(number) } };
    (orderedBody!.STContent as OrderedXmlNode[]).push(node);
    (state.textOrigins ??= new Map()).set(node, { kind: 'structured-text', path, line: number + 1,
      ...(variant !== undefined ? { onlineEditType: variant } : {}), derivedAttributes: ['Number'] });
  }
  // Namespace-qualified vendor Lines were not consumed by the producer's
  // empty-namespace selector. Preserve them before the appended lines.
  const combined = [...values(groupedBody.Line), ...groupedLines];
  groupedBody.Line = combined.length === 1 ? combined[0] : combined;
  attributesLast(groupedBody);
  (state.sidecars ??= new Set()).add(path);
  return sourceText;
}
