import type { PlcEncodedData, PlcSourceElement } from '../../types/normalized';
import { parseXml, setOwn, XmlError, type XmlElement } from '../../xml/parse-xml';
import { createFailureResult, createSuccessResult, type ParseResult } from '../parser-interface';
import { createParseError, ParseErrorCodes, type ParseError } from '../parse-error';
import {
  checkParseExecution,
  createSourceSizeError,
  exceedsSourceByteLimit,
  resolveResourceLimits,
  withParseDeadline,
  type ParseOptions,
  type ParserResourceLimits,
} from '../resource-guards';
import {
  L5X_SOURCE_ATTRIBUTES,
  L5X_STRUCTURE_MEMBER_ORDER,
  L5X_TAG_DATA_VALUE_ORDER,
  type L5XOrderedStructureMember,
  type L5XOrderedTagDataValue,
} from './l5x-types';

/**
 * Content of one element: attributes under `@_name`, text under `#text` and
 * `#cdata`, and child elements under their name. A repeated child is an array.
 */
export type XmlNode = Record<string, unknown>;

/** The content of one XML file, before any check that it is a full L5X document. */
export interface DecodedXml {
  content: string;
  root: XmlElement;
  /** Encoding that the XML declaration names. */
  encoding?: string;
  xml: XmlNode;
  /** Every element, in the order of the file. */
  sourceElements: PlcSourceElement[];
  encodedData: PlcEncodedData[];
}

/** Check and decode one XML document or fragment. `onRead` receives the number of elements, also when the XML is damaged. */
export function readXml(content: string, options?: ParseOptions, onRead?: (nodes: number) => void): ParseResult<DecodedXml> {
  const execution = withParseDeadline(options);
  const limits = resolveResourceLimits(execution);
  let stopped = checkParseExecution(execution);
  if (stopped) return createFailureResult([stopped]);
  if (exceedsSourceByteLimit(content, limits.maxSourceBytes)) return createFailureResult([createSourceSizeError(limits.maxSourceBytes)]);
  try {
    const { root, encoding } = parseXml(content, { maxNodes: limits.maxXmlNodes, maxDepth: limits.maxXmlDepth }, () => {
      stopped = checkParseExecution(execution);
      if (stopped) throw new Error(stopped.message);
    });
    const decoded = { content, root, encoding, ...groupXml(root, content) };
    onRead?.(decoded.sourceElements.length);
    stopped = checkParseExecution(execution);
    return stopped ? createFailureResult([stopped]) : createSuccessResult(decoded);
  } catch (error) {
    if (stopped) return createFailureResult([stopped]);
    if (!(error instanceof XmlError)) throw error;
    if (error.code === 'INVALID') onRead?.(error.nodes);
    return createFailureResult([xmlParseError(error, content, limits)]);
  }
}

function xmlParseError(error: XmlError, content: string, limits: ParserResourceLimits): ParseError {
  const location = { offset: error.offset };
  if (error.code === 'NODES') return createParseError(
    `The L5X document has more than ${limits.maxXmlNodes.toLocaleString()} XML elements. Export a smaller controller scope, or increase maxXmlNodes only for trusted input.`,
    { code: ParseErrorCodes.XML_NODE_LIMIT_EXCEEDED, location });
  if (error.code === 'DEPTH') return createParseError(
    `The L5X document is nested more than ${limits.maxXmlDepth} levels deep. Export a smaller controller scope, or increase maxXmlDepth only for trusted input.`,
    { code: ParseErrorCodes.XML_DEPTH_LIMIT_EXCEEDED, location });
  if (error.code === 'DOCTYPE') return createParseError('L5X input must not contain a DOCTYPE or custom XML entity declarations.',
    { code: ParseErrorCodes.UNSAFE_XML_ENTITY, location });
  const before = content.slice(0, error.offset);
  return createParseError(`The L5X file is incomplete or malformed. Re-export it from Studio 5000, then try again. ${error.message}`, {
    code: ParseErrorCodes.INVALID_XML,
    location: { line: before.split('\n').length, column: before.length - before.lastIndexOf('\n') },
    cause: error,
  });
}

const STRUCTURE_MEMBER_KINDS: Partial<Record<string, L5XOrderedStructureMember['kind']>> = {
  DataValueMember: 'atomic',
  StructureMember: 'structure',
  ArrayMember: 'array',
};

const TAG_DATA_VALUE_KINDS: Partial<Record<string, L5XOrderedTagDataValue['kind']>> = {
  DataValue: 'atomic',
  Array: 'array',
  Structure: 'structure',
  AlarmDigitalParameters: 'alarmDigital',
  AlarmAnalogParameters: 'alarmAnalog',
  AlarmConfig: 'alarmConfig',
};

/**
 * The path of a child element. A template string would keep each of its pieces in memory, for every element.
 * This path keeps two: the path of the parent, which its children share, and the last step.
 */
export const childPath = (parent: string, name: string, position: number): string => parent + ['/', name, '[', position, ']'].join('');

const hidden = (node: XmlNode, key: symbol, value: unknown) => Object.defineProperty(node, key, { value });

/** Group the children of every element by name, and list the elements and the protected content. */
export function groupXml(root: XmlElement, content: string): Pick<DecodedXml, 'xml' | 'sourceElements' | 'encodedData'> {
  const sourceElements: PlcSourceElement[] = [];
  const encodedData: PlcEncodedData[] = [];
  const attributeKeys = new Map<string, string>();
  const attributeKey = (name: string) => {
    let key = attributeKeys.get(name);
    if (key === undefined) attributeKeys.set(name, key = `@_${name}`);
    return key;
  };

  const group = (element: XmlElement, sourcePath: string, parentPath?: string): XmlNode | string => {
    const { name, attributes } = element;
    sourceElements.push(parentPath ? { sourcePath, parentPath, name, attributes } : { sourcePath, name, attributes });
    if (name === 'EncodedData') encodedData.push({ sourcePath, containerPath: parentPath ?? '', attributes: { ...attributes },
      payload: encodedPayload(element, content), capabilities: { inspectPayload: true, decodedView: false, semanticQuery: false } });
    const node: XmlNode = {};
    let counts: Map<string, number> | undefined; // Most elements have no child elements.
    const orderedKinds = name === 'Structure' || name === 'StructureMember' ? STRUCTURE_MEMBER_KINDS
      : name === 'Data' || name === 'DefaultData' ? TAG_DATA_VALUE_KINDS : undefined;
    const ordered: { kind: string; value: XmlNode }[] = [];
    let text = '';
    let cdata: string | undefined;
    let allText = '';
    for (const child of element.children) {
      if ('text' in child) {
        allText += child.text;
        // Exporters split text that contains "]]>" across CDATA sections. The sections are one value.
        if (child.cdata) cdata = (cdata ?? '') + child.text;
        else text += child.text;
        continue;
      }
      counts ??= new Map();
      const count = (counts.get(child.name) ?? 0) + 1;
      counts.set(child.name, count);
      const value = group(child, childPath(sourcePath, child.name, count), sourcePath);
      if (count === 1) setOwn(node, child.name, value);
      else if (count === 2) setOwn(node, child.name, [node[child.name], value]);
      else (node[child.name] as unknown[]).push(value);
      const kind = orderedKinds && Object.prototype.hasOwnProperty.call(orderedKinds, child.name) ? orderedKinds[child.name] : undefined;
      if (kind && typeof value === 'object') ordered.push({ kind, value });
      else if (kind && orderedKinds === TAG_DATA_VALUE_KINDS) ordered.push({ kind, value: {} });
    }
    // The text of a value is data, so its white space and its order count.
    const isValue = name === 'DataValue' || name === 'DataValueMember';
    if (isValue) text = allText;
    else {
      text = text.trim();
      if (cdata !== undefined) node['#cdata'] = cdata;
    }
    if (text) node['#text'] = text;
    const names = Object.keys(attributes);
    if (!names.length && !isValue && cdata === undefined && !counts) return text;
    for (const key of names) node[attributeKey(key)] = trimSpaces(attributes[key]);
    // The source keeps attribute spaces and the order of mixed children, which the grouped node cannot show.
    hidden(node, L5X_SOURCE_ATTRIBUTES, attributes);
    if (ordered.length) hidden(node, orderedKinds === TAG_DATA_VALUE_KINDS ? L5X_TAG_DATA_VALUE_ORDER : L5X_STRUCTURE_MEMBER_ORDER, ordered);
    return node;
  };

  const xml: XmlNode = {};
  setOwn(xml, root.name, group(root, `/${root.name}`));
  return { xml, sourceElements, encodedData };
}

/** Remove the spaces at both ends, but not a line break that the file wrote as a reference. */
export function trimSpaces(value: string): string {
  return value.startsWith(' ') || value.endsWith(' ') ? value.replace(/^ +| +$/g, '') : value;
}

/** The original characters of protected content, from its first text to its last. */
function encodedPayload(element: XmlElement, content: string): string {
  const texts = element.children.flatMap(child => 'text' in child
    ? [{ cdata: child.cdata, raw: content.slice(child.start, child.end) }] : []);
  const first = texts.findIndex(({ cdata, raw }) => cdata || raw.trim());
  // White space around child elements only formats the file.
  if (first < 0 && texts.length < element.children.length) return '';
  return texts.slice(Math.max(first, 0)).map(({ raw }) => raw).join('');
}
