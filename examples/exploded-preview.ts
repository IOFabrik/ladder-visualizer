import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  prepareBoundedPreviewComparison,
  type BoundedPreviewDetail, type BoundedPreviewSubject, type GitPreviewFileChange, type VerifiedExplodedPreviewSource,
} from 'ladder-visualizer';

/** The caller supplies two verified folders that do not change, and the file changes that Git reports. */
export async function inspectVerifiedPreviewPair(input: {
  identity: string;
  previous: VerifiedExplodedPreviewSource;
  current: VerifiedExplodedPreviewSource;
  files: readonly GitPreviewFileChange[];
  selectedPath: string;
  signal?: AbortSignal;
}): Promise<{ subjects: readonly BoundedPreviewSubject[]; selected: BoundedPreviewDetail }> {
  const comparison = await prepareBoundedPreviewComparison({
    identity: input.identity,
    previous: { state: 'present', source: input.previous },
    current: { state: 'present', source: input.current },
    files: input.files,
    signal: input.signal,
  });
  try {
    const subject = comparison.subjects.find(entry => entry.file.path === input.selectedPath);
    if (!subject) throw new Error('The selected path is not one of the changed files.');
    return { subjects: comparison.subjects, selected: await comparison.resolve(subject.id, input.signal) };
  } finally {
    comparison.dispose();
  }
}

function folderSource(directory: string): VerifiedExplodedPreviewSource {
  const files = readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile()).map(entry => join(entry.parentPath, entry.name));
  return {
    entries: files.map(file => ({ path: relative(directory, file).replaceAll('\\', '/'), sizeBytes: statSync(file).size })),
    readBytes: async (path, { offset, length }) => new Uint8Array(readFileSync(join(directory, path)).subarray(offset, offset + length)),
  };
}

/** An application passes the changes that Git reports. This example compares the bytes instead. */
function changedFiles(previous: string, current: string): GitPreviewFileChange[] {
  const paths = [previous, current].map(directory => folderSource(directory).entries.map(entry => entry.path));
  return [...new Set(paths.flat())].filter(path => path !== 'manifest.json').sort().flatMap((path): GitPreviewFileChange[] => {
    if (!paths[0].includes(path)) return [{ path, status: 'added' }];
    if (!paths[1].includes(path)) return [{ path, status: 'removed' }];
    return readFileSync(join(previous, path)).equals(readFileSync(join(current, path))) ? [] : [{ path, status: 'modified' }];
  });
}

async function main(): Promise<void> {
  const folders = process.argv.slice(2);
  if (folders.length !== 2) throw new Error('Usage: node exploded-preview.js PREVIOUS.preview CURRENT.preview');
  const files = changedFiles(folders[0], folders[1]);
  const changes = [];
  for (const { path, status } of files) {
    const { selected } = await inspectVerifiedPreviewPair({
      identity: folders.join(' '), previous: folderSource(folders[0]), current: folderSource(folders[1]), files, selectedPath: path,
    });
    changes.push({
      path, status, state: selected.state, diagnostics: selected.diagnostics,
      rungs: selected.entries.flatMap(entry => entry.routineDiff?.rungDiffs ?? []).filter(rung => rung.kind !== 'unchanged')
        .map(rung => ({ kind: rung.kind, previous: rung.oldRung?.raw, current: rung.newRung?.raw })),
    });
  }
  console.log(JSON.stringify(changes, null, 2));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  void main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
