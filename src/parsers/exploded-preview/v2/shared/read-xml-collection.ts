import type { PlcSourceElement } from '../../../../types/normalized';
import { readSourceAttributes } from '../../../l5x/l5x-types';
import type { DecodedXml, OrderedXmlNode, XmlNode } from '../../../l5x/read-xml';
import { SaxesParser } from 'saxes';
import type { PreviewDiagnostic, PreviewSnapshot } from '../../inventory';
import { PreviewOperationError } from '../../operation';
import { projectInlineValues } from './read-root-attributes';

export interface XmlAttachment {
  grouped: XmlNode;
  ordered: OrderedXmlNode[];
  /** Effective physical default namespace, needed by the producer's child XPath. */
  defaultNamespace?: string;
}
export interface XmlFileOrigin {
  readonly path: string;
  readonly sourceElement: PlcSourceElement;
  /** XML-interpreted, untrimmed values from the existing strict validation pass. */
  readonly native: { readonly namespace: string; readonly attributes: Readonly<Record<string, string>> };
  /** Logical attributes restored by the producer; sourceElement remains physical. */
  readonly derivedAttributes?: readonly string[];
}
export interface StructuredTextFileOrigin {
  readonly kind: 'structured-text';
  readonly path: string;
  /** One-based sidecar line under the producer's CRLF/LF split rule. */
  readonly line?: number;
  readonly onlineEditType?: string;
  readonly derivedAttributes?: readonly string[];
}
export type PreviewFileOrigin = XmlFileOrigin | StructuredTextFileOrigin;
export interface XmlFileRoot {
  path: string; decoded: DecodedXml; name: string; grouped: unknown; ordered: OrderedXmlNode;
}
export interface XmlAssemblyState {
  /** Decoded files retain physical content/sourceElements alongside the assembly trees. */
  files: Map<string, DecodedXml>;
  /** Ordered identity also covers empty/text-only grouped leaves, which have no object identity. */
  origins: Map<OrderedXmlNode, XmlFileOrigin>;
  /** Generated logical elements point to real text coordinates, not fabricated XML. */
  textOrigins?: Map<OrderedXmlNode, StructuredTextFileOrigin>;
  sidecars?: Set<string>;
  diagnostics: PreviewDiagnostic[];
}

/**
 * Pinned producer uses .NET StringComparer.OrdinalIgnoreCase on base filenames.
 * Match its simple scalar casing, without locale sorting, normalization or expansions.
 * Corrections below match .NET 10.0.12's Unicode tables against Node 22/Unicode 17;
 * new Unicode casing versions need the native differential repeated before changing this policy.
 */
function ordinalKey(value: string): number[] {
  const key: number[] = [];
  for (const scalar of value) {
    const point = scalar.codePointAt(0)!;
    if (point === 0x131 || point === 0x17f || point === 0xa7cf || point === 0xa7d3 || point === 0xa7d5
      || (point >= 0x16ebb && point <= 0x16ed3)) { key.push(point); continue; }
    if ((point >= 0x1f80 && point <= 0x1f87) || (point >= 0x1f90 && point <= 0x1f97)
      || (point >= 0x1fa0 && point <= 0x1fa7)) { key.push(point + 8); continue; }
    if (point === 0x1fb3 || point === 0x1fc3 || point === 0x1ff3) { key.push(point + 9); continue; }
    const upper = scalar.toUpperCase();
    key.push([...upper].length === 1 ? upper.codePointAt(0)! : point);
  }
  return key;
}
export function compareProducerNames(left: string, right: string): number {
  return compareKeys(ordinalKey(left), ordinalKey(right));
}
function compareKeys(left: number[], right: number[]): number {
  // Native non-ASCII comparison orders supplementary scalars after BMP scalars,
  // unlike JavaScript's UTF-16 string relational comparison.
  for (let index = 0; index < Math.min(left.length, right.length); index++) {
    if (left[index] !== right[index]) return left[index] - right[index];
  }
  return left.length - right.length;
}

function orderedElement(node: OrderedXmlNode): [string, OrderedXmlNode[]] | undefined {
  return Object.entries(node).find(([name, value]) =>
    name !== ':@' && !name.startsWith('#') && !name.startsWith('?') && Array.isArray(value)) as [string, OrderedXmlNode[]] | undefined;
}
const isObject = (value: unknown): value is XmlNode => typeof value === 'object' && value !== null && !Array.isArray(value);
const xmlSpace = '[ \\t\\r\\n]';
const xmlEquals = `${xmlSpace}*=${xmlSpace}*`;
// XML 1.0 declaration order/duplicates cannot be recovered from grouped attributes.
// Encoding syntax is checked here; the supported UTF-8 value is checked below.
const xmlDeclaration = new RegExp(`^<\\?xml${xmlSpace}+version${xmlEquals}(?:"1\\.0"|'1\\.0')`
  + `(?:${xmlSpace}+encoding${xmlEquals}(?:"[A-Za-z][A-Za-z0-9._-]*"|'[A-Za-z][A-Za-z0-9._-]*'))?`
  + `(?:${xmlSpace}+standalone${xmlEquals}(?:"(?:yes|no)"|'(?:yes|no)'))?${xmlSpace}*\\?>`);

/** Only eligible wrappers participate in uniqueness; grouped occurrence indices stay physical. */
export function findXmlAttachment(
  parent: XmlAttachment | undefined, name: string,
  options?: { eligible?: (node: OrderedXmlNode) => boolean; materializeEmpty?: boolean },
): XmlAttachment | undefined {
  if (!parent) return undefined;
  const matches = parent.ordered.filter(node => orderedElement(node)?.[0] === name)
    .map((node, index) => ({ node, index })).filter(({ node }) => !options?.eligible || options.eligible(node));
  if (matches.length !== 1) return undefined;
  const siblings = parent.grouped[name], { node, index } = matches[0];
  const value = options?.eligible && Array.isArray(siblings) ? siblings[index] : siblings;
  if (value !== '' && !isObject(value)) return undefined;
  if (isObject(value) && (typeof value['#text'] === 'string' && value['#text'].trim()
    || typeof value['#cdata'] === 'string' && value['#cdata'].trim())) return undefined;
  const grouped = value === '' ? {} : value;
  if (value === '' && options?.materializeEmpty !== false) {
    if (Array.isArray(siblings)) siblings[index] = grouped;
    else parent.grouped[name] = grouped;
  }
  return { grouped, ordered: orderedElement(node)![1], defaultNamespace:
    readSourceAttributes(node[':@']).xmlns ?? parent.defaultNamespace ?? '' };
}

/** Native unprefixed XPath selects only children in the empty namespace. */
export function findXmlChild(
  parent: XmlAttachment | undefined, name: string, options?: { materializeEmpty?: boolean },
): XmlAttachment | undefined {
  const inherited = parent?.defaultNamespace ?? readSourceAttributes(parent?.grouped).xmlns ?? '';
  return findXmlAttachment(parent, name, { ...options,
    eligible: node => (readSourceAttributes(node[':@']).xmlns ?? inherited) === '' });
}

/** Decode once, retain physical evidence, and choose the element after any XML declaration/PI. */
export function readXmlFile(snapshot: Pick<PreviewSnapshot, 'operation' | 'readRaw'>, path: string, state: XmlAssemblyState, nativeRootDepth: 0 | 3 | 5): XmlFileRoot | undefined {
  snapshot.operation.check(path);
  const bytes = snapshot.readRaw(path);
  if (!bytes) {
    state.diagnostics.push({ code: 'UNREADABLE_PREVIEW_XML', path, message: 'The XML entry could not be read.' });
    return undefined;
  }
  // Preview source offsets include a physical BOM and unchanged CRLF. Captured
  // bytes were already charged; this decode only consumes the shared node budget.
  const xmlFailure = (code: string, message: string): undefined => {
    state.diagnostics.push({ code, path, message });
    return undefined;
  };
  let content: string;
  try { content = new TextDecoder('utf-8', { ignoreBOM: true, fatal: true }).decode(bytes); }
  catch { return xmlFailure('INVALID_PREVIEW_XML_ENCODING', 'Preview XML requires valid UTF-8 bytes.'); }
  const result = snapshot.operation.decodeXml(content, path);
  if (!result.success || !result.data) {
    // A terminal guard remains terminal; only a file-local decode failure can
    // return here while sibling files continue within the same work budget.
    snapshot.operation.check(path);
    for (const issue of result.errors ?? []) state.diagnostics.push({
      code: issue.code ?? 'INVALID_PREVIEW_XML', path, message: issue.message,
    });
    return undefined;
  }
  const decoded = result.data;
  let declarations = 0;
  const inspectDeclarations = (nodes: OrderedXmlNode[]) => {
    for (const node of nodes) {
      snapshot.operation.check(path);
      if (Object.keys(node).some(name => name.toLowerCase() === '?xml')) declarations++;
      const element = orderedElement(node);
      if (element) inspectDeclarations(element[1]);
    }
  };
  // Ordered PI nodes distinguish reserved targets from text in CDATA/comments.
  inspectDeclarations(decoded.ordered);
  if (declarations && (declarations !== 1 || !xmlDeclaration.test(content.startsWith('\uFEFF') ? content.slice(1) : content))) {
    return xmlFailure('INVALID_PREVIEW_XML_DECLARATION', 'Preview XML requires an XML 1.0 declaration at the start, with version, optional encoding, then optional standalone.');
  }
  // Use the shared parser's declaration metadata; byte transport is explicitly
  // UTF-8, so another declared encoding cannot silently change project content.
  const declaration = decoded.ordered.find(node => '?xml' in node)?.[':@'] as XmlNode | undefined;
  const encoding = declaration?.['@_encoding'];
  if (encoding !== undefined && (typeof encoding !== 'string' || encoding.toUpperCase() !== 'UTF-8')) {
    return xmlFailure('UNSUPPORTED_PREVIEW_XML_ENCODING', 'Preview XML supports only an omitted encoding or a UTF-8 declaration.');
  }
  const roots = decoded.ordered.filter(node => orderedElement(node));
  if (roots.length !== 1) {
    state.diagnostics.push({ code: 'INVALID_PREVIEW_XML_ROOT', path, message: 'A split XML entry requires exactly one element root.' });
    return undefined;
  }
  // Validate only: the shared decoder remains the sole XML tree. Keep its
  // encoding/declaration/resource guards first, including the DTD rejection.
  const native: XmlFileOrigin['native'][] = [];
  try {
    const validator = new SaxesParser({ xmlns: true });
    validator.on('error', error => { throw error; });
    validator.on('opentag', tag => {
      snapshot.operation.check(path);
      native.push({ namespace: tag.uri, attributes: Object.fromEntries(Object.values(tag.attributes)
        .filter(attribute => attribute.uri === '').map(attribute => [attribute.name, attribute.value])) });
    });
    for (let start = 0; start < content.length; start += 8192) {
      snapshot.operation.check(path);
      validator.write(content.slice(start, start + 8192));
    }
    validator.close();
    snapshot.operation.check(path);
  } catch (error) {
    if (error instanceof PreviewOperationError) throw error;
    return xmlFailure('INVALID_XML', 'Preview XML must be well-formed XML 1.0.');
  }
  const rootName = orderedElement(roots[0])![0];
  const array = (value: unknown): unknown[] => value === undefined ? [] : Array.isArray(value) ? value : [value];
  const ownerRoutines = (owner: unknown) => isObject(owner)
    ? array(owner.Routines).flatMap(wrapper => isObject(wrapper) ? array(wrapper.Routine) : []) : [];
  let inlineRoutines: unknown[] = [];
  if (rootName === 'Program' || rootName === 'AddOnInstructionDefinition') inlineRoutines = ownerRoutines(decoded.xml[rootName]);
  else if (rootName === 'RSLogix5000Content') {
    for (const controller of array(isObject(decoded.xml[rootName]) ? decoded.xml[rootName].Controller : undefined)) {
      if (!isObject(controller)) continue;
      for (const [collection, owner] of [['Programs', 'Program'], ['AddOnInstructionDefinitions', 'AddOnInstructionDefinition']]) {
        for (const wrapper of array(controller[collection])) {
          if (isObject(wrapper)) inlineRoutines.push(...array(wrapper[owner]).flatMap(ownerRoutines));
        }
      }
    }
  }
  if (inlineRoutines.some(routine => {
    if (!isObject(routine)) return false;
    const bodies = array(routine.FBDContent);
    return bodies.length > 0 && (bodies.length !== 1 || isObject(bodies[0]) && Object.prototype.hasOwnProperty.call(bodies[0], '@_OnlineEditType'));
  })) return xmlFailure('UNSUPPORTED_FBD_ONLINE_EDIT', 'The physical owner contains repeated or online-edit FBD bodies. Use Raw to inspect the separate edit variants.');
  // The decoder shares grouped attribute maps with physical headers. Detach
  // those headers before projecting the private semantic attribute view.
  for (const header of decoded.sourceElements) {
    snapshot.operation.check(path);
    header.attributes = { ...header.attributes };
  }
  state.files.set(path, decoded);
  let index = 0;
  const visit = (nodes: OrderedXmlNode[]) => {
    for (const node of nodes) {
      snapshot.operation.check(path);
      const element = orderedElement(node);
      if (!element) continue;
      state.origins.set(node, Object.freeze({ path, sourceElement: decoded.sourceElements[index], native: native[index++] }));
      visit(element[1]);
    }
  };
  visit(decoded.ordered);
  const name = orderedElement(roots[0])![0];
  const root = { path, decoded, name, grouped: decoded.xml[name], ordered: roots[0] };
  projectInlineValues(root, snapshot, nativeRootDepth);
  // Text-only wildcard roots have no grouped object identity to update in place.
  root.grouped = decoded.xml[name];
  return root;
}

/** Whole subtrees are appended to the explicit parent, retaining every grouped/ordered identity. */
export function readXmlCollection(
  snapshot: PreviewSnapshot,
  entries: readonly { path: string }[],
  parent: XmlAttachment | undefined,
  state: XmlAssemblyState,
  nativeRootDepth: 3 | 5,
  transform?: (roots: readonly XmlFileRoot[]) => readonly XmlFileRoot[],
): void {
  const ordered = entries.map(({ path }) => {
    snapshot.operation.check(path);
    return { path, key: ordinalKey(path.slice(path.lastIndexOf('/') + 1, -4)) };
  }).sort((left, right) => compareKeys(left.key, right.key));
  const roots: XmlFileRoot[] = [];
  for (const { path } of ordered) {
    snapshot.operation.check(path);
    if (!parent) {
      state.diagnostics.push({ code: 'MISSING_PREVIEW_ATTACHMENT', path,
        message: 'The detached XML entry has no unique valid collection parent in its descriptor.' });
      continue;
    }
    const root = readXmlFile(snapshot, path, state, nativeRootDepth);
    if (root) roots.push(root);
  }
  if (!parent) return;
  // Producer transforms only detached elements before appending to inline XML.
  for (const root of transform ? transform(roots) : roots) {
    snapshot.operation.check(root.path);
    const previous = parent.grouped[root.name];
    if (previous === undefined) parent.grouped[root.name] = root.grouped;
    else if (Array.isArray(previous)) previous.push(root.grouped);
    else parent.grouped[root.name] = [previous, root.grouped];
    parent.ordered.push(root.ordered);
  }
}
