import { readdir, readFile, stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  openExplodedPreview, compareExplodedPreviews, diffPreviewFiles, prepareBoundedPreviewComparison,
  type PreviewSource, type ExplodedPreviewRevision, type ExplodedPreviewComparison, type GitPreviewFileChange,
  type VerifiedExplodedPreviewSource, type BoundedPreviewSubject, type BoundedPreviewDetail,
} from 'ladder-visualizer';

/** The caller supplies two already verified immutable captures and actual Git records. */
export async function inspectVerifiedPreviewPair(input: {
  identity: string;
  previous: VerifiedExplodedPreviewSource;
  current: VerifiedExplodedPreviewSource;
  files: readonly GitPreviewFileChange[];
  selectedPath: string;
  signal?: AbortSignal;
}): Promise<{ subjects: readonly BoundedPreviewSubject[]; selected: BoundedPreviewDetail }> {
  // Verification and original-byte retention belong to the caller. Opening full
  // normalized previews here would defeat the selected-content memory bound.
  const comparison = await prepareBoundedPreviewComparison({
    identity: input.identity,
    previous: { state: 'present', source: input.previous },
    current: { state: 'present', source: input.current },
    files: input.files,
    signal: input.signal,
  });
  try {
    const subject = comparison.subjects.find(entry => entry.file.path === input.selectedPath);
    if (!subject) throw new Error('The selected path is not one of the supplied file subjects.');
    const selected = await comparison.resolve(subject.id, input.signal);
    return { subjects: comparison.subjects, selected };
  } finally {
    comparison.dispose();
  }
}

// Adapters enumerate actual files, including manifest.json, and supply original bytes.
async function folderSource(directory: string): Promise<PreviewSource> {
  const files = new Map<string, string>();
  const entries: Array<{ path: string; sizeBytes: number }> = [];
  async function visit(absolute: string, relative = ''): Promise<void> {
    for (const entry of (await readdir(absolute, { withFileTypes: true })).sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0)) {
      const path = relative ? `${relative}/${entry.name}` : entry.name;
      const location = join(absolute, entry.name);
      if (entry.isDirectory()) await visit(location, path);
      else if (entry.isFile()) {
        files.set(path, location);
        entries.push({ path, sizeBytes: (await stat(location)).size });
      } else throw new Error(`Expected a regular preview file or directory: ${path}`);
    }
  }
  await visit(resolve(directory));
  return { entries, readBytes: async path => {
    const location = files.get(path);
    if (!location) throw new Error(`Unknown preview entry: ${path}`);
    return new Uint8Array(await readFile(location));
  } };
}

function describe(revision: ExplodedPreviewRevision) {
  return { integrity: revision.integrity.status, layoutAvailable: revision.layout.available,
    parseStatus: revision.parseResult.status, resources: revision.parseResult.data?.resources.length ?? 0,
    diagnostics: revision.diagnostics, availability: revision.availability,
    readableFiles: revision.entries.filter(entry => entry.state === 'captured').map(entry => entry.path) };
}

function original(revision: ExplodedPreviewRevision, path: string) {
  const bytes = revision.readRaw(path);
  if (bytes === undefined) return { state: 'unavailable' };
  let text: string | undefined;
  try { text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes); }
  catch { /* Binary originals remain accessible through readRaw; do not invent decoded text. */ }
  return { state: 'captured', sizeBytes: bytes.byteLength, ...(text !== undefined ? { text } : {}) };
}

async function main(): Promise<void> {
  const paths = process.argv.slice(2);
  if (paths.length !== 2) throw new Error('Usage: node exploded-preview.js PREVIOUS.preview CURRENT.preview');
  const previous: ExplodedPreviewRevision = await openExplodedPreview(await folderSource(paths[0]));
  const current: ExplodedPreviewRevision = await openExplodedPreview(await folderSource(paths[1]));
  // This folder example has no Git transport. Its illustrative file subjects
  // come from captured byte observations; applications pass actual Git records.
  const bytes = diffPreviewFiles(previous, current);
  const files: GitPreviewFileChange[] = [...bytes.projectFiles, ...bytes.metadataFiles]
    .map(file => ({ path: file.path, status: file.kind }));
  for (const file of bytes.unavailable) {
    if (!files.some(record => record.path === file.path)) files.push({ path: file.path, status: 'modified' });
  }
  const comparison: ExplodedPreviewComparison = compareExplodedPreviews(previous, current, files);
  const subjects = comparison.subjects.map(subject => ({
    file: subject.file, state: subject.state, source: subject.source, coverage: subject.coverage,
    previous: subject.previous.evidence, current: subject.current.evidence,
    controllerChanges: subject.typed?.controllerInfo.changes ?? null,
    routines: subject.routines.map(affected => {
      const sides: Record<string, unknown> = {};
      for (const side of ['previous', 'current'] as const) {
        const selected = affected[side];
        if (!selected) continue;
        // Resolve each physical origin through the revision that owns the model.
        sides[side] = { owner: selected.owner.data.name, ownerKind: selected.owner.kind,
          routine: selected.routine.data.name, origin: comparison[side].resolveSource(selected.routine.sourcePath)[0] };
      }
      return { name: affected.diff.name, kind: affected.diff.kind, ...sides };
    }),
    originals: { previous: original(previous, subject.previous.path), current: original(current, subject.current.path) },
  }));
  console.log(JSON.stringify({ subjectSource: 'folder-byte-observations',
    previous: describe(previous), current: describe(current), subjects,
    metadataFiles: comparison.metadataFiles, diagnostics: comparison.diagnostics,
  }, null, 2));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  void main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
