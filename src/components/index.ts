// Ladder and function block diagrams
export { InlineDiffRung, VirtualizedLadderDiagram, type VirtualizedLadderDiagramProps } from './svg';
export { FBDDiagram, type FBDDiagramDiagnostic } from './fbd';

// Tag Table
export { TagTable } from './TagTable';
export { AttributeTable } from './AttributeTable';
export { ConfigurationTable } from './ConfigurationTable';
export { SourceAttributeInspector } from './SourceAttributeInspector';

// Generic Table (type only)
export type { ColumnDefinition } from './table/GenericTable';

// Controller Info
export { ControllerInfo } from './ControllerInfo';

// Structured Text Viewer
export { StructuredTextViewer } from './StructuredTextViewer';
export { StructuredTextComparison } from './StructuredTextComparison';
export { RawRoutineViewer } from './RawRoutineViewer';

// Module Info Table
export { ModuleInfoTable } from './ModuleInfoTable';

export { ComparisonPropertyGrid } from './comparison/ComparisonPropertyGrid';
export { ComparisonSequence } from './comparison/ComparisonSequence';
export { ContinuousTable, MetadataTable, useMetadataRows } from './table/ContinuousTable';
export type { ContinuousColumn } from './table/ContinuousTable';
