import {
  canonicalPreviewPath, type PreviewDiagnostic, type PreviewIntegrity, type PreviewSnapshot,
} from '../parsers/exploded-preview/inventory';
import { V2_LAYOUT } from '../parsers/exploded-preview/v2/layout';

/** Satisfied by an opened revision without accessing the opener's private state. */
export type PreviewFileRevision = Pick<PreviewSnapshot, 'entries' | 'readRaw'> & { readonly integrity: PreviewIntegrity };
export type PreviewFileEvidence =
  | { readonly state: 'captured'; readonly sizeBytes: number }
  | { readonly state: 'absent' | 'unreadable' | 'missing' | 'unknown' };
export interface PreviewFilePair {
  readonly path: string;
  readonly previous: PreviewFileEvidence;
  readonly current: PreviewFileEvidence;
}
export interface PreviewFileChange extends PreviewFilePair { readonly kind: 'added' | 'removed' | 'modified' }
export interface PreviewFileDiagnostic extends PreviewDiagnostic { readonly revision: 'previous' | 'current' }
export interface PreviewFileComparison {
  readonly previous: PreviewFileRevision;
  readonly current: PreviewFileRevision;
  readonly projectFiles: readonly PreviewFileChange[];
  readonly metadataFiles: readonly PreviewFileChange[];
  /** Incomplete byte or inventory evidence; a path can also have a proven byte change. */
  readonly unavailable: readonly PreviewFilePair[];
  readonly diagnostics: readonly PreviewFileDiagnostic[];
  readonly source: { readonly status: 'identical' | 'different' | 'unavailable'; readonly fidelity: 'bytes' };
}

const comparePaths = (left: string, right: string) => left < right ? -1 : left > right ? 1 : 0;
const metadata = new Set(Object.entries(V2_LAYOUT.files)
  .filter(([, role]) => role === 'manifest' || role === 'options' || role === 'attributes')
  .map(([path]) => path.toUpperCase()));
const sameBytes = (left: Uint8Array, right: Uint8Array) => left.byteLength === right.byteLength
  && left.every((value, index) => value === right[index]);

/**
 * Compare original bytes only. Cross-revision path identity is case-sensitive;
 * within-revision path safety/collision checks belong to snapshot capture.
 * No decoding, hashing, supplier I/O or reuse of a disposed opening operation.
 */
export function diffPreviewFiles(previous: PreviewFileRevision, current: PreviewFileRevision): PreviewFileComparison {
  const paths = new Set<string>();
  const diagnostics: PreviewFileDiagnostic[] = [];
  const index = (revision: PreviewFileRevision, side: 'previous' | 'current') => {
    const observed = new Map(revision.entries.map(entry => [entry.path, entry]));
    // The root manifest is required even when it could not be read/decoded.
    const expected = new Set(['manifest.json']);
    for (const file of revision.integrity.manifest?.files ?? []) {
      const path = canonicalPreviewPath(file.path);
      if (path !== undefined) expected.add(path);
    }
    for (const path of [...observed.keys(), ...expected]) paths.add(path);
    for (const diagnostic of revision.integrity.diagnostics) diagnostics.push(Object.freeze({ ...diagnostic,
      path: canonicalPreviewPath(diagnostic.path) ?? diagnostic.path, revision: side }));
    return (path: string): { evidence: PreviewFileEvidence; bytes?: Uint8Array } => {
      if (observed.has(path)) {
        const bytes = revision.readRaw(path);
        return bytes === undefined ? { evidence: Object.freeze({ state: 'unreadable' }) }
          : { evidence: Object.freeze({ state: 'captured', sizeBytes: bytes.byteLength }), bytes };
      }
      return { evidence: Object.freeze({ state: expected.has(path) ? 'missing'
        : revision.integrity.status === 'valid' ? 'absent' : 'unknown' }) };
    };
  };
  const oldFile = index(previous, 'previous'), newFile = index(current, 'current');
  const gaps = new Set(diagnostics.map(diagnostic => diagnostic.path));
  const projectFiles: PreviewFileChange[] = [], metadataFiles: PreviewFileChange[] = [], unavailable: PreviewFilePair[] = [];
  for (const path of [...paths].sort(comparePaths)) {
    const old = oldFile(path), next = newFile(path);
    const pair = Object.freeze({ path, previous: old.evidence, current: next.evidence });
    let kind: PreviewFileChange['kind'] | undefined;
    if (old.bytes !== undefined && next.bytes !== undefined) {
      if (!sameBytes(old.bytes, next.bytes)) kind = 'modified';
    } else if (old.evidence.state === 'absent' && next.bytes !== undefined) kind = 'added';
    else if (old.bytes !== undefined && next.evidence.state === 'absent') kind = 'removed';
    if (kind) (metadata.has(path.toUpperCase()) ? metadataFiles : projectFiles).push(Object.freeze({ ...pair, kind }));
    if (gaps.has(path) || [old.evidence, next.evidence].some(evidence => evidence.state !== 'captured' && evidence.state !== 'absent')) {
      unavailable.push(pair);
    }
  }
  diagnostics.sort((left, right) => comparePaths(left.path, right.path)
    || (left.revision === right.revision ? 0 : left.revision === 'previous' ? -1 : 1)
    || comparePaths(left.code, right.code) || comparePaths(left.message, right.message));
  const status = previous.integrity.status !== 'valid' || current.integrity.status !== 'valid' || unavailable.length
    ? 'unavailable' : projectFiles.length || metadataFiles.length ? 'different' : 'identical';
  return Object.freeze({ previous, current, projectFiles: Object.freeze(projectFiles), metadataFiles: Object.freeze(metadataFiles),
    unavailable: Object.freeze(unavailable), diagnostics: Object.freeze(diagnostics), source: Object.freeze({ status, fidelity: 'bytes' }) });
}
