import type { NormalizedController, NormalizedAOI, NormalizedModule } from './controller';
import type { NormalizedProgram } from './program';
import type { NormalizedRoutine } from './routine';
import type { NormalizedRung } from './rung';
import type { NormalizedTag } from './tag';
import type { NormalizedDataType } from './data-type';
import type { RungSourceSpan } from '../instructions';

export type PlcResourceRole = 'target' | 'context' | 'reference';
export type PlcExportTarget =
  | 'Controller'
  | 'Program'
  | 'Routine'
  | 'Rung'
  | 'Tag'
  | 'DataType'
  | 'AddOnInstructionDefinition'
  | 'Module';
export interface PlcResourceData {
  controller: NormalizedController;
  program: NormalizedProgram;
  routine: NormalizedRoutine;
  rung: NormalizedRung;
  tag: NormalizedTag;
  dataType: NormalizedDataType;
  aoi: NormalizedAOI;
  module: NormalizedModule;
}
/** IDs are deterministic within a document, not stable across exports or edits. */
export type PlcResource = {
  [K in keyof PlcResourceData]: {
    kind: K;
    id: string;
    sourcePath: string;
    ownerId?: string;
    role: PlcResourceRole;
    data: PlcResourceData[K];
  };
}[keyof PlcResourceData];

/** fast-xml-parser subtree: attributes use @_ and text/CDATA use #text/#cdata. */
export type ParsedXmlValue = string | { [name: string]: ParsedXmlValue | ParsedXmlValue[] };
export interface PlcVendorFragment {
  /** One-based element occurrence path; attribute paths end in /@Name. */
  path: string;
  /** Source representations may overlap normalized fields intentionally. */
  reason: 'unmodeled' | 'protected' | 'source-representation';
  value: ParsedXmlValue;
}
export interface PlcSourceMapping {
  sourcePath: string;
  /** Omitted for a field on document.source. */
  resourceId?: string;
  /** Dot-separated field path on resource.data or document.source. */
  field: string;
}

/** An exact logical element/leaf, or a normalized field in this document. */
export type PlcSourceQuery = string | {
  /** Omitted only for a field on document.source. */
  resourceId?: string;
  field: string;
  /** Optional instruction/branch range in a rung's raw text, never XML-file offsets. */
  textSpan?: RungSourceSpan;
};
export interface PlcSourceOrigin {
  readonly filePath: string;
  /** Original XML element, or #L<one-based line> for a structured-text sidecar (empty for the complete sidecar). */
  readonly sourcePath: string;
  readonly logicalPath: string;
  /** Relative leaf such as /@Name or /#cdata; a derived attribute can be absent physically. */
  readonly memberPath?: string;
  readonly resourceId?: string;
  readonly field?: string;
  readonly derived: boolean;
  /** Omitted for XML. Sidecar origins identify actual text, never synthetic XML elements. */
  readonly kind?: 'structured-text';
  readonly line?: number;
  /** Absence and a present empty edit variant remain distinct. */
  readonly onlineEditType?: string;
  /** Half-open UTF-16 offsets into the owning rung.raw, not the XML file. */
  readonly textSpan?: Readonly<RungSourceSpan>;
}
export interface PlcSourceLookup {
  /** Multiple recorded bindings remain multiple origins. Unknown/unavailable queries return []. */
  resolveSource(query: PlcSourceQuery): readonly PlcSourceOrigin[];
  /** All nearest owning resource wrappers in document order, including repeated physical occurrences. */
  ownersOf(filePath: string): readonly PlcResource[];
}

/** An exported XML element's own attributes, before typed normalization. */
export interface PlcSourceElement {
  /** Location in this document, not an identity for matching different revisions. */
  sourcePath: string;
  parentPath?: string;
  name: string;
  /** XML-decoded strings, including unknown attributes, whitespace and empty values. */
  attributes: Record<string, string>;
}
/** An opaque EncodedData wrapper, independent of the model containing its XML. */
export interface PlcEncodedData {
  sourcePath: string;
  containerPath: string;
  /** Wrapper attribute names omit XML parser prefixes; values retain their source spelling. */
  attributes: Record<string, string>;
  /** Direct encoded text/CDATA, retained without trimming or decoding. */
  payload: string;
  capabilities: {
    inspectPayload: true;
    decodedView: false;
    semanticQuery: false;
  };
}
export interface PlcDocument {
  source: {
    format: 'l5x';
    schemaRevision?: string;
    softwareRevision?: string;
    targetType: PlcExportTarget;
    targetName: string;
    /** Kept as a decimal string to avoid losing unsignedLong precision. */
    targetCount?: string;
    containsContext?: boolean;
  };
  /** Includes export targets, owned children and contextual dependencies. */
  resources: PlcResource[];
  /** Every XML element header in source order. Optional for legacy/custom documents. */
  sourceElements?: PlcSourceElement[];
  /** Opaque wrappers in XML source order, separate from normalized resources. */
  encodedData: PlcEncodedData[];
  /** Paths of the declared export family; may refer to encodedData source paths. */
  targetIds: string[];
  fragments: PlcVendorFragment[];
  /** Accounting for source leaves represented by typed fields. */
  mappings: PlcSourceMapping[];
}
