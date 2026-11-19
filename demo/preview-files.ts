import type { diffPreviewFiles, AffectedPreviewRoutine, ExplodedPreviewComparison, GitPreviewFileChange } from '../src';

/** Illustrative folder subjects, not Git evidence. Applications supply their own captured Git records. */
export function folderPreviewFileChanges(bytes: ReturnType<typeof diffPreviewFiles>): GitPreviewFileChange[] {
  const files: GitPreviewFileChange[] = [...bytes.projectFiles, ...bytes.metadataFiles].map(file => ({ path: file.path, status: file.kind }));
  for (const file of bytes.unavailable) {
    if (!files.some(record => record.path === file.path)) files.push({ path: file.path, status: 'modified' });
  }
  return files;
}

/** Source ownership includes sidecars; matching names or descriptor paths cannot establish ownership. */
export function focusedPreviewFiles(comparison: ExplodedPreviewComparison | undefined, focused: AffectedPreviewRoutine | undefined) {
  if (!comparison || !focused) return [];
  return comparison.subjects.filter(subject =>
    !!focused.previous && subject.previous.owners.includes(focused.previous.routine)
    || !!focused.current && subject.current.owners.includes(focused.current.routine));
}
