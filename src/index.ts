/**
 * PLC Ladder Logic Visualizer
 *
 * A TypeScript module for parsing and visualizing Allen-Bradley/Rockwell PLC export data.
 * 
 * ## Styling
 * 
 * Import the default styles to get the base theme:
 * ```ts
 * import 'ladder-visualizer/styles';
 * ```
 * 
 * Or import just the CSS variables for custom styling:
 * ```ts
 * import 'ladder-visualizer/styles/variables';
 * ```
 * 
 * Override CSS custom properties in your own CSS:
 * ```css
 * :root {
 *   --ladder-power-rail-color: #your-color;
 *   --ladder-wire-color: #your-gray;
 * }
 * ```
 * 
 * For dark mode, apply the `.ladder-visualizer-dark` class:
 * ```tsx
 * <div className={isDark ? 'ladder-visualizer-dark' : ''}>
 *   <VirtualizedLadderDiagram routine={routine} />
 * </div>
 * ```
 */

// Only the names that an application uses are public.

// Project model and theme types
export { clearAOIs, createEmptyInstructionRegistry } from './types';
export type {
  AOILocalTag, AOIParameter, Instruction, InstructionContext, LadderDiagramTheme, ModuleConnection,
  NormalizedAOI, NormalizedArrayTagValue, NormalizedController, NormalizedDataType, NormalizedDataTypeMember,
  NormalizedDecoratedTagValue, NormalizedFBDAttachment, NormalizedFBDBody, NormalizedFBDConnection,
  NormalizedFBDElement, NormalizedModule, NormalizedProgram, NormalizedProgramLocalTag,
  NormalizedProgramParameter, NormalizedRoutine, NormalizedRoutineType, NormalizedRung, NormalizedTag,
  NormalizedTagComment, NormalizedTagData, NormalizedTask, NormalizedTrend, NormalizedTrendPen, PlcDocument,
  PlcEncodedData, PlcResource, PlcSourceElement, PlcSourceMapping, PlcVendorFragment,
} from './types';
export { findSourceElement } from './source-elements';
export { buildModuleHierarchy } from './module-hierarchy';
export type { ModuleHierarchyNode } from './module-hierarchy';

// Parsers
export {
  createInstructionContextFromController, hasUnavailableOwnerDeclarations, indexExplodedPreview,
  loadExplodedPreviewDeclaration, loadExplodedPreviewProperties, loadExplodedPreviewRoutine,
  parseDocumentString, registerAOIsFromController,
} from './parsers';
export type {
  ExplodedPreviewDeclaration, ExplodedPreviewDeclarationResult, ExplodedPreviewIndex, ExplodedPreviewOwner,
  ExplodedPreviewPropertyEntry, ExplodedPreviewPropertyResult, ExplodedPreviewRoutineEntry,
  ExplodedPreviewRoutineResult, ParseLocation, ParseResult, ParseStatus, PreviewDiagnostic,
  VerifiedExplodedPreviewSource,
} from './parsers';

// Comparison
export {
  buildInlineDiffModel, diffControllers, diffDocuments, diffFBD, prepareBoundedPreviewComparison,
  valuesEqual,
} from './diff';
export type {
  AOIDiff, BoundedPreviewComparison, BoundedPreviewDetail, BoundedPreviewDetailEntry, BoundedPreviewItem,
  BoundedPreviewRevisionInput, BoundedPreviewSubject, BoundedPreviewValue, ChangeKind, CorrespondenceIssue,
  DataTypeMemberDiff, DocumentDiff, DocumentRevisionInput, GitPreviewFileChange, InlineDiffRungModel,
  L5XDiff, ParameterDiff, PreviewResourcePair, ProgramDiff, ProgramLocalTagDiff, PropertyChange, RoutineDiff,
  RungDiff, TagDiff, TaskDiff,
} from './diff';

// Ladder layout
export {
  buildInlineDiffRungLayout, calculateInlineDiffRungMinWidth, calculateMinDiagramWidth, calculateRungLayouts,
  MIN_RUNG_HEIGHT, RAIL_VISUAL_WIDTH,
} from './layout';

// React components
export {
  AttributeTable, ComparisonPropertyGrid, ComparisonSequence, ConfigurationTable, ContinuousTable,
  ControllerInfo, FBDDiagram, InlineDiffRung, MetadataTable, ModuleInfoTable, RawRoutineViewer,
  SourceAttributeInspector, StructuredTextComparison, StructuredTextViewer, TagTable, useMetadataRows,
  VirtualizedLadderDiagram,
} from './components';
export type { ContinuousColumn, FBDDiagramDiagnostic, VirtualizedLadderDiagramProps } from './components';
