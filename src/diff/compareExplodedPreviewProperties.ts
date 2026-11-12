import type { ExplodedPreviewPropertyKind } from '../parsers/exploded-preview/index-exploded-preview';
import type { ExplodedPreviewPropertyResult } from '../parsers/exploded-preview/load-exploded-preview-properties';
import type { PreviewDiagnostic } from '../parsers/exploded-preview/inventory';
import { AOI_PROPS, PROGRAM_PROPS, diffControllerInfo, diffModules } from './diffControllers';
import { diffTasks } from './diffTasks';
import { diffProperties, matchByKey } from './matching';
import { taskOwnsProgramDeclaration } from './taskAssignments';
import type { ChangeKind, PropertyChange } from './types';

export type ExplodedPreviewPropertyComparisonSide =
  | { readonly kind: 'loaded'; readonly result: ExplodedPreviewPropertyResult }
  | { readonly kind: 'absent' }
  | { readonly kind: 'unavailable' };
export type ExplodedPreviewPropertyCoverage = 'available' | 'absent' | 'unavailable';
export interface ExplodedPreviewPropertyDifference {
  readonly name: string;
  readonly kind: ChangeKind;
  readonly propertyChanges?: readonly PropertyChange[];
}
export interface ExplodedPreviewPropertyDiff {
  readonly kind: ExplodedPreviewPropertyKind;
  readonly diff: ExplodedPreviewPropertyDifference;
}
export interface ExplodedPreviewPropertyComparison {
  readonly available: boolean;
  readonly propertyDiffs: readonly ExplodedPreviewPropertyDiff[];
  readonly previous: ExplodedPreviewPropertyComparisonSide;
  readonly current: ExplodedPreviewPropertyComparisonSide;
  readonly diagnostics: readonly PreviewDiagnostic[];
  readonly coverage: { readonly previous: ExplodedPreviewPropertyCoverage; readonly current: ExplodedPreviewPropertyCoverage };
}

const coverage = (side: ExplodedPreviewPropertyComparisonSide): ExplodedPreviewPropertyCoverage =>
  side.kind !== 'loaded' ? side.kind : side.result.model && side.result.entry ? 'available' : 'unavailable';

function namedProperties<T extends { name: string }>(previous: T | undefined, current: T | undefined, properties: string[]): ExplodedPreviewPropertyDifference[] {
  const { added, removed, matched } = matchByKey(previous ? [previous] : [], current ? [current] : [], value => value.name);
  const diffs: ExplodedPreviewPropertyDifference[] = [
    ...added.map(value => ({ name: value.name, kind: 'added' as const })),
    ...removed.map(value => ({ name: value.name, kind: 'removed' as const })),
  ];
  for (const { oldItem, newItem } of matched) {
    const propertyChanges = diffProperties(oldItem as unknown as Record<string, unknown>, newItem as unknown as Record<string, unknown>, properties);
    if (propertyChanges.length) diffs.push({ name: oldItem.name, kind: 'modified', propertyChanges });
  }
  return diffs;
}

/** Compare existing selected property semantics without constructing project models. */
export function compareExplodedPreviewProperties(previous: ExplodedPreviewPropertyComparisonSide, current: ExplodedPreviewPropertyComparisonSide): ExplodedPreviewPropertyComparison {
  const before = previous.kind === 'loaded' ? previous.result : undefined, after = current.kind === 'loaded' ? current.result : undefined;
  const previousCoverage = coverage(previous), currentCoverage = coverage(current);
  const diagnostics = [...(before?.diagnostics ?? []), ...(after?.diagnostics ?? [])];
  let available = previousCoverage !== 'unavailable' && currentCoverage !== 'unavailable'
    && (previousCoverage === 'available' || currentCoverage === 'available');
  if (available && before?.model && after?.model && before.model.kind !== after.model.kind) {
    available = false;
    diagnostics.push({ code: 'INCOMPARABLE_PREVIEW_PROPERTIES', path: after.sourcePath ?? '', message: 'The selected definitions have different property kinds.' });
  }
  const model = after?.model ?? before?.model;
  const propertyDiffs: ExplodedPreviewPropertyDiff[] = [];
  if (available && model) {
    const oldModel = before?.model, newModel = after?.model;
    let diffs: ExplodedPreviewPropertyDifference[] = [];
    switch (model.kind) {
      case 'controller': {
        const oldValue = oldModel?.kind === 'controller' ? oldModel.value : undefined, newValue = newModel?.kind === 'controller' ? newModel.value : undefined;
        if (oldValue && newValue) {
          const propertyChanges = diffControllerInfo(oldValue, newValue).changes;
          if (propertyChanges.length) diffs = [{ name: oldValue.name, kind: 'modified', propertyChanges }];
        } else diffs = [{ name: (newValue ?? oldValue)!.name, kind: newValue ? 'added' : 'removed' }];
        break;
      }
      case 'program': {
        const oldValue = oldModel?.kind === 'program' ? oldModel.value : undefined, newValue = newModel?.kind === 'program' ? newModel.value : undefined;
        const oldContext = before?.assignmentContext, newContext = after?.assignmentContext;
        const owned = oldValue && newValue && oldContext?.available && newContext?.available
          && taskOwnsProgramDeclaration(oldValue, oldContext.programs, oldContext.tasks)
          && taskOwnsProgramDeclaration(newValue, newContext.programs, newContext.tasks);
        diffs = namedProperties(oldValue, newValue, owned ? PROGRAM_PROPS.filter(property => property !== 'executingTaskName') : PROGRAM_PROPS);
        break;
      }
      case 'aoi': diffs = namedProperties(oldModel?.kind === 'aoi' ? oldModel.value : undefined, newModel?.kind === 'aoi' ? newModel.value : undefined, AOI_PROPS); break;
      case 'task': diffs = diffTasks(oldModel?.kind === 'task' ? [oldModel.value] : [], newModel?.kind === 'task' ? [newModel.value] : []); break;
      case 'module': diffs = diffModules(oldModel?.kind === 'module' ? [oldModel.value] : [], newModel?.kind === 'module' ? [newModel.value] : []); break;
    }
    propertyDiffs.push(...diffs.map(diff => ({ kind: model.kind, diff })));
  }
  return { available, propertyDiffs, previous, current, diagnostics, coverage: { previous: previousCoverage, current: currentCoverage } };
}
