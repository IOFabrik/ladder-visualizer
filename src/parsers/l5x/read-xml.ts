import { XMLParser, XMLValidator } from 'fast-xml-parser';
import type { PlcEncodedData, PlcSourceElement } from '../../types/normalized';
import { createFailureResult, createSuccessResult, type ParseResult } from '../parser-interface';
import { createParseError, ParseErrorCodes, type ParseError } from '../parse-error';
import {
  checkParseExecution,
  createSourceSizeError,
  exceedsSourceByteLimit,
  inspectXmlResources,
  resolveResourceLimits,
  withParseDeadline,
  type ParseOptions,
} from '../resource-guards';
import {
  L5X_STRUCTURE_MEMBER_ORDER,
  L5X_TAG_DATA_VALUE_ORDER,
  L5X_SOURCE_ATTRIBUTES,
  readSourceAttributes,
  type L5XOrderedStructureMember,
  type L5XOrderedTagDataValue,
  type L5XTagData,
  type L5XTagStructure,
} from './l5x-types';
import { collectEncodedData, preserveEncodedLineEndings } from './l5x-encoded-data';

/** Decoded physical XML and evidence, before any full-document validation. */
export interface DecodedXml {
  xml: XmlNode;
  ordered: OrderedXmlNode[];
  content: string;
  sourceElements: PlcSourceElement[];
  encodedData: PlcEncodedData[];
}

/**
 * XML Parser configuration options for L5X files
 */
const XML_PARSER_OPTIONS = {
  // Preserve attributes with @ prefix
  ignoreAttributes: false,
  attributeNamePrefix: '@_',

  // Handle CDATA sections (rung text, comments, descriptions)
  // We want to treat CDATA content the same as regular text
  cdataPropName: '#cdata',

  // Preserve text content
  textNodeName: '#text',

  // Trim whitespace from text content
  trimValues: true,

  // Parse attribute values appropriately
  parseAttributeValue: false,

  // Parse tag values appropriately
  parseTagValue: false,

  // Handle numeric strings as strings (preserve leading zeros, etc.)
  numberParseOptions: {
    leadingZeros: false,
    hex: false,
    skipLike: /.*/,
  },

  // Process tag names (keep as-is)
  transformTagName: undefined,

  // Don't remove namespace prefixes
  removeNSPrefix: false,

  // Allow boolean attributes
  allowBooleanAttributes: true,

  // Comments are not processed (use false, not boolean)
  commentPropName: false as const,

  // Only XML's built-in entities are processed. DTD declarations are rejected
  // before parsing so custom entity expansion cannot consume unbounded work.
  processEntities: true,

  // Handle HTML entities
  htmlEntities: false,

  // Also parse CDATA as text nodes (important for L5X)
  alwaysCreateTextNode: false,
};

const xmlParser = new XMLParser(XML_PARSER_OPTIONS);
const orderedXmlParser = new XMLParser({ ...XML_PARSER_OPTIONS, preserveOrder: true, trimValues: false });
const encodedXmlParser = new XMLParser({
  ...XML_PARSER_OPTIONS, preserveOrder: true, trimValues: false, processEntities: false,
});

/** Guard and decode one XML document or fragment without requiring an L5X root. */
export function readXml(input: string | ArrayBuffer, options?: ParseOptions, onScanned?: (nodes: number) => void): ParseResult<DecodedXml> {
  const executionOptions = withParseDeadline(options);
  const limits = resolveResourceLimits(executionOptions);
  const executionError = checkParseExecution(executionOptions);
  if (executionError) return createFailureResult([executionError]);
  if (exceedsSourceByteLimit(input, limits.maxSourceBytes)) {
    return createFailureResult([createSourceSizeError(limits.maxSourceBytes)]);
  }
  const content = typeof input === 'string' ? input : new TextDecoder('utf-8').decode(input);
  const resourceError = inspectXmlResources(content, limits, executionOptions, onScanned);
  if (resourceError) return createFailureResult([resourceError]);
  const validationError = validateXML(content);
  if (validationError) return createFailureResult([validationError]);

  try {
    const xml = xmlParser.parse(content) as XmlNode;
    const ordered = orderedXmlParser.parse(content) as OrderedXmlNode[];
    // Annotate each physical tree once; these symbols preserve decorated order
    // and untrimmed source attributes when callers later assemble fragments.
    const sourceElements = annotateSource(xml, ordered);
    let encodedData: PlcEncodedData[] = [];
    if (/<EncodedData(?=[\s>])/.test(content)) {
      const source = preserveEncodedLineEndings(content);
      encodedData = collectEncodedData(encodedXmlParser.parse(source.xml) as OrderedXmlNode[], source.restore);
    }
    const completionError = checkParseExecution(executionOptions);
    if (completionError) return createFailureResult([completionError]);
    return createSuccessResult({ xml, ordered, content, sourceElements, encodedData });
  } catch (error) {
    return createFailureResult([createParseError('Invalid XML format', {
      code: ParseErrorCodes.INVALID_XML, cause: error,
    })]);
  }
}

/**
 * Validate XML well-formedness before decoding it. fast-xml-parser's parser is
 * intentionally lenient unless validation is requested separately, which can
 * otherwise allow truncated or mismatched L5X documents to be normalized.
 */
function validateXML(content: string): ParseError | undefined {
  const validationResult = XMLValidator.validate(content, {
    allowBooleanAttributes: XML_PARSER_OPTIONS.allowBooleanAttributes,
  });

  if (validationResult === true) {
    return undefined;
  }

  return createParseError(
    `The L5X file is incomplete or malformed. Re-export it from Studio 5000, then try again. ${validationResult.err.msg}`,
    {
      code: ParseErrorCodes.INVALID_XML,
      location: {
        line: validationResult.err.line,
        column: validationResult.err.col,
      },
      cause: validationResult.err,
    }
  );
}

export type XmlNode = Record<string, unknown>;
export type OrderedXmlNode = Record<string, unknown>;

const STRUCTURE_MEMBER_KINDS = {
  DataValueMember: 'atomic',
  StructureMember: 'structure',
  ArrayMember: 'array',
} as const;

const TAG_DATA_VALUE_KINDS = {
  DataValue: 'atomic',
  Array: 'array',
  Structure: 'structure',
  AlarmDigitalParameters: 'alarmDigital',
  AlarmAnalogParameters: 'alarmAnalog',
  AlarmConfig: 'alarmConfig',
} as const;

function isXmlNode(value: unknown): value is XmlNode {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function orderedText(children: OrderedXmlNode[]): string {
  return children.map((child) => {
    if (typeof child['#text'] === 'string') return child['#text'];
    return Array.isArray(child['#cdata']) ? orderedText(child['#cdata'] as OrderedXmlNode[]) : '';
  }).join('');
}

/** Capture all element attributes and overlay decorated order in one source traversal. */
function annotateSource(parsedRoot: XmlNode, orderedRoot: OrderedXmlNode[]): PlcSourceElement[] {
  const elements: PlcSourceElement[] = [];
  function visit(
    parsedParent: XmlNode,
    orderedChildren: OrderedXmlNode[],
    parentElement?: string,
    parentPath?: string
  ): void {
    const occurrences = new Map<string, number>();
    const members: L5XOrderedStructureMember[] = [];
    const dataValues: L5XOrderedTagDataValue[] = [];

    for (const orderedChild of orderedChildren) {
      const entry = Object.entries(orderedChild).find(
        ([name]) => name !== ':@' && !name.startsWith('#') && !name.startsWith('?')
      );
      if (!entry) continue;

      const [elementName, children] = entry;
      const occurrence = occurrences.get(elementName) ?? 0;
      occurrences.set(elementName, occurrence + 1);
      const sourcePath = parentPath ? `${parentPath}/${elementName}[${occurrence + 1}]` : `/${elementName}`;
      const attributes = readSourceAttributes(orderedChild[':@']);
      elements.push({ sourcePath, ...(parentPath ? { parentPath } : {}), name: elementName, attributes });
      const groupedChild = parsedParent[elementName];
      let parsedChild = Array.isArray(groupedChild)
        ? groupedChild[occurrence]
        : occurrence === 0
          ? groupedChild
          : undefined;

      // Share the captured map with configuration normalization without changing
      // the primary tree's trimmed values or existing typed normalization rules.
      if (isXmlNode(parsedChild)) {
        // Exporters split text that contains "]]>" across CDATA sections. The sections are one value.
        if (Array.isArray(parsedChild['#cdata'])) parsedChild['#cdata'] = parsedChild['#cdata'].join('');
        Object.defineProperty(parsedChild, L5X_SOURCE_ATTRIBUTES, { value: attributes, enumerable: false });
      }

      if ((elementName === 'DataValue' || elementName === 'DataValueMember')
        && (typeof parsedChild === 'string' || isXmlNode(parsedChild)) && Array.isArray(children)) {
        const value: XmlNode = typeof parsedChild === 'string' ? {} : parsedChild;
        const text = orderedText(children as OrderedXmlNode[]);
        delete value['#cdata'];
        if (text) value['#text'] = text;
        parsedChild = value;
      }

      if (parentElement === 'Structure' || parentElement === 'StructureMember') {
        const kind = STRUCTURE_MEMBER_KINDS[
          elementName as keyof typeof STRUCTURE_MEMBER_KINDS
        ];
        if (kind && isXmlNode(parsedChild)) {
          members.push({ kind, value: parsedChild } as L5XOrderedStructureMember);
        }
      }

      if (parentElement === 'Data' || parentElement === 'DefaultData') {
        const kind = TAG_DATA_VALUE_KINDS[
          elementName as keyof typeof TAG_DATA_VALUE_KINDS
        ];
        // Attribute-free leaf nodes are strings, including empty and text-only values.
        const isStringElement = typeof parsedChild === 'string';
        if (kind && (isXmlNode(parsedChild) || isStringElement)) {
          const value = isStringElement ? {} : parsedChild;
          dataValues.push({
            kind,
            value,
          } as L5XOrderedTagDataValue);
        }
      }

      if (Array.isArray(children)) {
        visit(isXmlNode(parsedChild) ? parsedChild : {}, children as OrderedXmlNode[], elementName, sourcePath);
      }
    }

    if ((parentElement === 'Structure' || parentElement === 'StructureMember') && members.length) {
      Object.defineProperty(parsedParent as L5XTagStructure, L5X_STRUCTURE_MEMBER_ORDER, {
        value: members,
        enumerable: false,
      });
    }
    if ((parentElement === 'Data' || parentElement === 'DefaultData') && dataValues.length) {
      Object.defineProperty(parsedParent as L5XTagData, L5X_TAG_DATA_VALUE_ORDER, {
        value: dataValues,
        enumerable: false,
      });
    }
  }

  visit(parsedRoot, orderedRoot);
  return elements;
}
