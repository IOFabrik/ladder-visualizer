import type { ExplodedPreviewDeclarationResult } from '../parsers/exploded-preview/load-exploded-preview-declaration';
import type { PreviewDiagnostic } from '../parsers/exploded-preview/inventory';
import { diffAOILocalTags, diffAOIParameters, diffDataTypes, diffProgramLocalTags, diffProgramParameters, diffTags } from './diffControllers';
import type { AOILocalTagDiff, AOIParameterDiff, DataTypeDiff, ParameterDiff, ProgramLocalTagDiff, TagDiff } from './types';

export type ExplodedPreviewDeclarationComparisonSide =
  | { readonly kind: 'loaded'; readonly result: ExplodedPreviewDeclarationResult }
  | { readonly kind: 'absent' }
  | { readonly kind: 'unavailable' };
export type ExplodedPreviewDeclarationCoverage = 'available' | 'absent' | 'unavailable';
export type ExplodedPreviewDeclarationDiff =
  | { readonly kind: 'tag'; readonly diff: TagDiff }
  | { readonly kind: 'programParameter'; readonly diff: ParameterDiff }
  | { readonly kind: 'programLocalTag'; readonly diff: ProgramLocalTagDiff }
  | { readonly kind: 'aoiParameter'; readonly diff: AOIParameterDiff }
  | { readonly kind: 'aoiLocalTag'; readonly diff: AOILocalTagDiff }
  | { readonly kind: 'dataType'; readonly diff: DataTypeDiff };

export interface ExplodedPreviewDeclarationComparison {
  readonly available: boolean;
  readonly declarationDiffs: readonly ExplodedPreviewDeclarationDiff[];
  readonly previous: ExplodedPreviewDeclarationComparisonSide;
  readonly current: ExplodedPreviewDeclarationComparisonSide;
  readonly diagnostics: readonly PreviewDiagnostic[];
  readonly coverage: {
    readonly previous: ExplodedPreviewDeclarationCoverage;
    readonly current: ExplodedPreviewDeclarationCoverage;
  };
}

const coverage = (side: ExplodedPreviewDeclarationComparisonSide): ExplodedPreviewDeclarationCoverage =>
  side.kind !== 'loaded' ? side.kind : side.result.model && side.result.declaration ? 'available' : 'unavailable';

/** Compare supported fields of one declaration within its existing owner identity. */
export function compareExplodedPreviewDeclarations(
  previous: ExplodedPreviewDeclarationComparisonSide, current: ExplodedPreviewDeclarationComparisonSide,
): ExplodedPreviewDeclarationComparison {
  const before = previous.kind === 'loaded' ? previous.result : undefined;
  const after = current.kind === 'loaded' ? current.result : undefined;
  const previousCoverage = coverage(previous), currentCoverage = coverage(current);
  const diagnostics = [...(before?.diagnostics ?? []), ...(after?.diagnostics ?? [])];
  let available = previousCoverage !== 'unavailable' && currentCoverage !== 'unavailable'
    && (previousCoverage === 'available' || currentCoverage === 'available');
  if (available && before?.model && after?.model && (before.model.kind !== after.model.kind
    || before.declaration?.scope !== after.declaration?.scope || before.ownerName !== after.ownerName)) {
    available = false;
    diagnostics.push({ code: 'INCOMPARABLE_PREVIEW_DECLARATIONS', path: after.sourcePath ?? '', message: 'The selected declarations have different kinds or owner scopes.' });
  }
  const declarationDiffs: ExplodedPreviewDeclarationDiff[] = [];
  const model = after?.model ?? before?.model;
  if (available && model) {
    const oldModel = before?.model, newModel = after?.model;
    switch (model.kind) {
      case 'tag': declarationDiffs.push(...diffTags(oldModel?.kind === 'tag' ? [oldModel.value] : [], newModel?.kind === 'tag' ? [newModel.value] : []).map(diff => ({ kind: 'tag' as const, diff }))); break;
      case 'programParameter': declarationDiffs.push(...diffProgramParameters(oldModel?.kind === 'programParameter' ? [oldModel.value] : [], newModel?.kind === 'programParameter' ? [newModel.value] : []).map(diff => ({ kind: 'programParameter' as const, diff }))); break;
      case 'programLocalTag': declarationDiffs.push(...diffProgramLocalTags(oldModel?.kind === 'programLocalTag' ? [oldModel.value] : [], newModel?.kind === 'programLocalTag' ? [newModel.value] : []).map(diff => ({ kind: 'programLocalTag' as const, diff }))); break;
      case 'aoiParameter': declarationDiffs.push(...diffAOIParameters(oldModel?.kind === 'aoiParameter' ? [oldModel.value] : [], newModel?.kind === 'aoiParameter' ? [newModel.value] : []).map(diff => ({ kind: 'aoiParameter' as const, diff }))); break;
      case 'aoiLocalTag': declarationDiffs.push(...diffAOILocalTags(oldModel?.kind === 'aoiLocalTag' ? [oldModel.value] : [], newModel?.kind === 'aoiLocalTag' ? [newModel.value] : []).map(diff => ({ kind: 'aoiLocalTag' as const, diff }))); break;
      case 'dataType': declarationDiffs.push(...diffDataTypes(oldModel?.kind === 'dataType' ? [oldModel.value] : [], newModel?.kind === 'dataType' ? [newModel.value] : []).map(diff => ({ kind: 'dataType' as const, diff }))); break;
    }
  }
  return { available, declarationDiffs, previous, current, diagnostics, coverage: { previous: previousCoverage, current: currentCoverage } };
}
