import type { AffectedPreviewRoutine, ExplodedPreviewComparison } from '../src';

/** File ownership includes routine sidecars; names and descriptor paths do not establish ownership. */
export function focusedPreviewFiles(comparison: ExplodedPreviewComparison | undefined, focused: AffectedPreviewRoutine | undefined) {
  if (!comparison || !focused) return [];
  return comparison.projectFiles.filter(file =>
    !!focused.previous && comparison.previous.ownersOf(file.path).includes(focused.previous.routine)
    || !!focused.current && comparison.current.ownersOf(file.path).includes(focused.current.routine));
}
