export { parseDocumentString } from './parse-document';

// AOI registration utilities
export { createInstructionContextFromController, registerAOIsFromController } from './aoi-registration';

// Parse results
export type { ParseResult, ParseStatus } from './parser-interface';

// Parser resource guards and orchestration options
export type { ParseOptions } from './resource-guards';

// Parse errors
export type { ParseLocation } from './parse-error';

export type { PreviewDiagnostic } from './exploded-preview/inventory';

export { indexExplodedPreview } from './exploded-preview/index-exploded-preview';
export { hasUnavailableOwnerDeclarations } from './exploded-preview/selected-owner-scope';
export type {
  VerifiedExplodedPreviewSource, ExplodedPreviewIndex, ExplodedPreviewRoutineEntry, ExplodedPreviewOwner,
  ExplodedPreviewDeclaration, ExplodedPreviewPropertyEntry,
} from './exploded-preview/index-exploded-preview';

export { loadExplodedPreviewRoutine } from './exploded-preview/load-exploded-preview-routine';
export type { ExplodedPreviewRoutineResult } from './exploded-preview/load-exploded-preview-routine';

export { loadExplodedPreviewDeclaration } from './exploded-preview/load-exploded-preview-declaration';
export type { ExplodedPreviewDeclarationResult } from './exploded-preview/load-exploded-preview-declaration';

export { loadExplodedPreviewProperties } from './exploded-preview/load-exploded-preview-properties';
export type { ExplodedPreviewPropertyResult } from './exploded-preview/load-exploded-preview-properties';
