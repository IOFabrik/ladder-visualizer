import { readdir, readFile, stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import {
  openExplodedPreview, compareExplodedPreviews,
  type PreviewSource, type ExplodedPreviewRevision, type ExplodedPreviewComparison,
} from 'ladder-visualizer';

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
  const comparison: ExplodedPreviewComparison = compareExplodedPreviews(previous, current);
  const affectedRoutines = comparison.affectedRoutines.map(affected => {
    const sides: Record<string, unknown> = {};
    for (const side of ['previous', 'current'] as const) {
      const selected = affected[side];
      if (!selected) continue;
      // A resource and its original-file lookup always belong to the same revision.
      sides[side] = { owner: selected.owner.data.name, ownerKind: selected.owner.kind,
        routine: selected.routine.data.name, origin: comparison[side].resolveSource(selected.routine.id)[0] };
    }
    return { name: affected.diff.name, ...sides };
  });
  console.log(JSON.stringify({ previous: describe(previous), current: describe(current),
    summary: comparison.typed?.summary ?? null, controllerChanges: comparison.typed?.controllerInfo.changes ?? null,
    coverage: comparison.coverage, projectFiles: comparison.projectFiles, metadataFiles: comparison.metadataFiles,
    unavailable: comparison.unavailable, diagnostics: comparison.diagnostics, affectedRoutines,
    originalFiles: comparison.projectFiles.map(file => ({ path: file.path,
      previous: original(previous, file.path), current: original(current, file.path) })),
  }, null, 2));
}

void main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
