/** RLL metadata is independent of React and of the parser models. */
export type RLLCategory = 'input' | 'output' | 'compare' | 'math' | 'timer' | 'counter' | 'aoi' | 'other';
export type RLLSymbolType = 'contact' | 'coil' | 'box';
export type RLLBindingStatus = 'resolved' | 'partial' | 'unavailable';
export type RLLRole = 'input' | 'output' | 'inout';
export type RLLAccess = 'read' | 'write' | 'read-write';

export interface RLLSourceSpan { start: number; end: number }

export interface RLLSourceInstruction {
  mnemonic: string;
  operands: readonly string[];
  operandSpans?: readonly RLLSourceSpan[];
  sourceSpan?: RLLSourceSpan;
}

/** The catalog generator still writes this list, always empty. Nothing reads it. */
interface CatalogEntry { provenance?: readonly never[] }

export interface RLLOperandDefinition extends CatalogEntry {
  id: string;
  label: string;
  description?: string;
  required?: boolean | null;
  conditions?: string;
  default?: string | null;
  limits?: string | null;
  format?: string | null;
  repetition?: { minimum: number; maximum: number; condition?: string };
  types?: readonly string[];
  typeAlternatives?: readonly { controllerFamilies: readonly string[]; types: readonly string[] }[];
  role?: RLLRole;
  access?: RLLAccess;
  member?: string;
}

/** A reviewed serialization rule; table row order alone never creates one. */
export interface RLLSignature extends CatalogEntry {
  kind: 'fixed' | 'jsr' | 'variadic' | 'timer' | 'unresolved';
  operands: readonly RLLOperandDefinition[];
  minimum: number;
  maximum: number;
  /** Only these argument positions are established if the remaining order is unresolved. */
  boundPositions?: readonly number[];
  /** A known exported first-operand type can distinguish structure variants. */
  firstOperandTypes?: readonly string[];
}

export interface RLLInstructionDefinition extends CatalogEntry {
  id: string;
  mnemonic: string;
  displayName: string;
  summary?: string;
  notes?: readonly string[];
  category: RLLCategory;
  symbolType: RLLSymbolType;
  softwareMajor?: number;
  /** Exact supported controller family identifiers; absent only for Add-On Instructions of the source. */
  controllerFamilies?: readonly string[];
  signatures: readonly RLLSignature[];
}

export interface RLLAOIParameter {
  name: string;
  usage: 'Input' | 'Output' | 'InOut';
  dataType?: string;
  required?: boolean;
  visible?: boolean;
}

export interface RLLAOIDefinition {
  name: string;
  description?: string;
  parameters: readonly RLLAOIParameter[];
}

export interface RLLResolutionContext {
  softwareRevision?: string;
  processorType?: string;
  aois?: readonly RLLAOIDefinition[];
  lookupOperandType?: (operand: string, sourceIndex: number) => string | undefined;
}

export interface RLLBoundOperand {
  sourceIndex: number;
  raw: string;
  span?: RLLSourceSpan;
  operandId?: string;
  label?: string;
  types?: readonly string[];
  role?: RLLRole;
  access?: RLLAccess;
  memberReference?: string;
}

export interface RLLPresentationRow {
  sourceIndex: number;
  label: string;
  value: string;
  /** Proven symbolic reference, deliberately separate from the exact raw value. */
  memberReference?: string;
}

export interface RLLPresentation {
  symbolType: RLLSymbolType;
  category: RLLCategory;
  displayName: string;
  rows: readonly RLLPresentationRow[];
}

export interface RLLDiagnostic {
  code: 'RLL_METADATA_UNAVAILABLE' | 'RLL_ARITY_MISMATCH' | 'RLL_AMBIGUOUS_SIGNATURE' | 'RLL_INVALID_INPUT_COUNT' | 'RLL_UNRESOLVED_OPERAND' | 'RLL_AOI_SIGNATURE_UNRESOLVED';
  message: string;
  severity: 'warning' | 'info';
  reason?: 'missing-version' | 'unsupported-version' | 'missing-controller' | 'unsupported-controller' | 'unknown-instruction' | 'unsupported-context';
  sourceIndex?: number;
  span?: RLLSourceSpan;
}

export interface RLLInstructionBinding {
  status: RLLBindingStatus;
  definition?: RLLInstructionDefinition;
  operands: readonly RLLBoundOperand[];
  presentation: RLLPresentation;
  diagnostics: readonly RLLDiagnostic[];
}
