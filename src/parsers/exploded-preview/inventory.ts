import type { ParseError } from '../parse-error';
import { createPreviewOperation, PreviewOperationError, type PreviewOperation } from './operation';

/** One observed file. Unverified size hints may reject before I/O; actual bytes are charged separately. */
export interface PreviewSourceEntry {
  readonly path: string;
  readonly sizeBytes: number;
}

/** Environment adapters supply bytes without exposing filesystem or browser objects. */
export interface PreviewSource {
  readonly entries: readonly PreviewSourceEntry[];
  /** Called once per accepted entry, with its original supplier spelling. */
  readBytes(path: string): Promise<Uint8Array>;
}

export interface PreviewDiagnostic {
  readonly code: string;
  /** Canonical relative path, or the rejected original spelling for an unsafe path. */
  readonly path: string;
  readonly message: string;
}

export interface PreviewSnapshotEntry extends PreviewSourceEntry {
  readonly state: 'captured' | 'unreadable';
  readonly capturedSizeBytes?: number;
}

export interface PreviewSnapshot {
  /** Internal work context shared through verification and later decoding. */
  readonly operation: PreviewOperation;
  readonly entries: readonly PreviewSnapshotEntry[];
  readonly diagnostics: readonly PreviewDiagnostic[];
  /** Exact-case lookup after normalizing separators; metadata is immutable. */
  getEntry(path: string): PreviewSnapshotEntry | undefined;
  /** A fresh copy of captured bytes. Unreadable, rejected and unknown paths return undefined. */
  readRaw(path: string): Uint8Array | undefined;
}

/**
 * Windows-produced profile: reject reserved names/characters and trailing dots or
 * spaces in every component. Normalize separators without resolving traversal.
 * https://learn.microsoft.com/en-us/windows/win32/fileio/naming-a-file
 * Device basename/space policy also follows CPython's ntpath.isreserved:
 * https://github.com/python/cpython/blob/main/Lib/ntpath.py
 * Console aliases: https://learn.microsoft.com/en-us/windows/win32/api/fileapi/nf-fileapi-createfilew#consoles
 */
export function canonicalPreviewPath(path: string): string | undefined {
  // eslint-disable-next-line no-control-regex -- Windows filenames forbid ASCII control characters.
  if (typeof path !== 'string' || /[\u0000-\u001f<>:"|?*]/.test(path)) return undefined;
  const canonical = path.replace(/\\/g, '/');
  const reservedDevice = /^(?:CON|PRN|AUX|NUL|CONIN\$|CONOUT\$|COM[1-9¹²³]|LPT[1-9¹²³])$/i;
  if (canonical.startsWith('/') || canonical.split('/').some(part =>
    !part || part === '.' || part === '..' || /[. ]$/.test(part)
      || reservedDevice.test(part.split('.')[0].replace(/ +$/, '')))) {
    return undefined;
  }
  return canonical;
}

const comparePaths = (left: string, right: string) => left < right ? -1 : left > right ? 1 : 0;

/** Shared path accounting for observed and declared inventories; never performs I/O. */
export function indexPreviewEntries(sourceEntries: readonly PreviewSourceEntry[], operation: PreviewOperation) {
  const diagnostics: PreviewDiagnostic[] = [];
  const candidates: Array<{ path: string; supplierPath: string; sizeBytes: number; key: string }> = [];
  const byCase = new Map<string, typeof candidates>();
  for (const entry of sourceEntries) {
    const supplierPath = entry.path;
    operation.check(supplierPath);
    const path = canonicalPreviewPath(supplierPath);
    if (path === undefined) {
      diagnostics.push({ code: 'INVALID_PREVIEW_PATH', path: supplierPath,
        message: 'Preview entries require safe Windows-compatible relative paths without traversal, device names or ambiguous components.' });
      continue;
    }
    // Invariant uppercase conservatively rejects Unicode aliases (including
    // sigma forms) and expansions too, rather than depending on locale sorting.
    const key = path.toUpperCase();
    const candidate = { path, supplierPath, sizeBytes: entry.sizeBytes, key };
    candidates.push(candidate);
    const group = byCase.get(key) ?? [];
    group.push(candidate);
    byCase.set(key, group);
  }

  const rejected = new Set<string>();
  for (const [key, group] of byCase) {
    operation.check();
    if (group.length > 1) {
      rejected.add(key);
      for (const entry of group) diagnostics.push({ code: 'PREVIEW_PATH_COLLISION', path: entry.path,
        message: 'Duplicate or case-colliding preview paths cannot be captured unambiguously.' });
    }
  }
  // Slash markers keep all descendants contiguous, including when a-0 sorts
  // between the plain keys a and a/b. Each key is scanned once after sorting.
  const conflicting = new Set<string>();
  const prefixes = [...byCase.keys()].map(key => ({ key, marker: key + '/' }))
    .sort((left, right) => comparePaths(left.marker, right.marker));
  let ancestor: typeof prefixes[number] | undefined;
  for (const prefix of prefixes) {
    operation.check();
    if (ancestor && prefix.key.startsWith(ancestor.marker)) {
      conflicting.add(ancestor.key);
      conflicting.add(prefix.key);
    } else {
      ancestor = prefix;
    }
  }
  for (const key of conflicting) {
    rejected.add(key);
    for (const entry of byCase.get(key)!) diagnostics.push({ code: 'PREVIEW_PATH_CONFLICT', path: entry.path,
      message: 'A preview file path conflicts with another entry beneath that path.' });
  }

  return { entries: candidates.filter(entry => !rejected.has(entry.key))
    .sort((left, right) => comparePaths(left.path, right.path)), diagnostics };
}

/**
 * Validate the complete inventory before I/O, then retain private copies of safely
 * readable originals. Public paths use slashes and preserve case. Adapters receive
 * the validated original path, so backslash-bearing supplier keys remain usable.
 * Unsafe or ambiguous entries never reach the adapter; independent safe files do.
 */
export async function capturePreviewSnapshot(
  source: PreviewSource,
  operation: PreviewOperation = createPreviewOperation(),
): Promise<PreviewSnapshot> {
  const diagnostics: PreviewDiagnostic[] = [];
  let entries: PreviewSnapshotEntry[] = [];
  const captured = new Map<string, Uint8Array>();
  try {
    const supplied = source.entries;
    const count = supplied.length;
    operation.checkFileCount(count);
    // Copy the bounded list once; path getters cannot change a later list/count.
    const indexed = indexPreviewEntries(Array.from({ length: count }, (_, index) => supplied[index]), operation);
    diagnostics.push(...indexed.diagnostics);
    entries = indexed.entries.map(({ path, sizeBytes }) => Object.freeze({ path, sizeBytes, state: 'unreadable' }));
    operation.checkByteHints(indexed.entries);
    const readBytes = source.readBytes.bind(source);
    let next = 0;
    const worker = async () => {
      while (next < indexed.entries.length) {
        const index = next++;
        const { path, supplierPath, sizeBytes } = indexed.entries[index];
        try {
          operation.check(path);
          const bytes = await operation.wait(() => readBytes(supplierPath), path);
          if (!(bytes instanceof Uint8Array)) throw new TypeError('Expected a byte array');
          operation.chargeBytes(bytes.byteLength, path);
          // Do not use supplier.slice(): Node Buffer.slice() aliases its bytes.
          const owned = new Uint8Array(bytes);
          operation.check(path);
          captured.set(path, owned);
          entries[index] = Object.freeze({ path, sizeBytes, state: 'captured', capturedSizeBytes: owned.byteLength });
        } catch (error) {
          if (error instanceof PreviewOperationError) return;
          diagnostics.push({ code: 'PREVIEW_READ_FAILED', path, message: 'The preview entry could not supply readable bytes.' });
        }
      }
    };
    await Promise.all(Array.from({ length: Math.min(operation.readConcurrency, indexed.entries.length) }, worker));
    operation.check();
  } catch (error) {
    if (!(error instanceof PreviewOperationError)) throw error;
    diagnostics.push(operationDiagnostic(error.issue));
  }
  const byPath = new Map(entries.map(entry => [entry.path, entry]));
  return Object.freeze({
    operation,
    entries: Object.freeze(entries),
    diagnostics: freezeDiagnostics(diagnostics),
    getEntry(path: string) {
      const canonical = canonicalPreviewPath(path);
      return canonical === undefined ? undefined : byPath.get(canonical);
    },
    readRaw(path: string) {
      const canonical = canonicalPreviewPath(path);
      const bytes = canonical === undefined ? undefined : captured.get(canonical);
      return bytes === undefined ? undefined : new Uint8Array(bytes);
    },
  });
}

/** Declared integrity evidence, never used as pre-read supplier size hints. */
export interface PreviewManifestFile {
  readonly path: string;
  readonly sizeBytes: number;
  readonly sha256: string;
}

/** Provenance is descriptive; inventory verification does not authenticate these claims. */
export interface PreviewManifest {
  readonly schemaVersion: 2;
  readonly source: { readonly path: string; readonly sha256: string; readonly sizeBytes: number };
  readonly generator: {
    readonly helperVersion: string;
    readonly vendorRevision: string;
    readonly formatVersion: number;
    readonly configurationSha256: string;
  };
  readonly files: readonly PreviewManifestFile[];
  readonly [name: string]: unknown;
}

export interface PreviewIntegrity {
  readonly status: 'valid' | 'invalid';
  readonly manifest?: PreviewManifest;
  readonly diagnostics: readonly PreviewDiagnostic[];
}

/** The manifest/inventory is accepted even when some declared bytes are locally unavailable. */
export function hasTrustedPreviewInventory(integrity: PreviewIntegrity): boolean {
  return !!integrity.manifest && integrity.diagnostics.every(issue =>
    ['PREVIEW_READ_FAILED', 'UNREADABLE_PREVIEW_ENTRY', 'MISSING_PREVIEW_ENTRY'].includes(issue.code));
}

function freezeDiagnostics(diagnostics: PreviewDiagnostic[]): readonly PreviewDiagnostic[] {
  return Object.freeze(diagnostics.sort((left, right) =>
    comparePaths(left.path, right.path) || comparePaths(left.code, right.code)).map(item => Object.freeze(item)));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

const isDigest = (value: unknown): value is string => typeof value === 'string' && /^[a-f\d]{64}$/i.test(value);
const isSize = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;

/** Freeze parsed JSON iteratively so nested provenance cannot mutate after verification. */
function freezeJson(root: object, operation: PreviewOperation): void {
  const pending = [root];
  let count = 0;
  while (pending.length) {
    if ((count++ & 1023) === 0) operation.check('manifest.json');
    const item = pending.pop()!;
    for (const value of Object.values(item)) {
      if (value !== null && typeof value === 'object') pending.push(value);
    }
    Object.freeze(item);
  }
}

/**
 * Verify only inventory membership and original bytes. No XML, layout, ACD or
 * signature interpretation occurs here, and all snapshot originals remain available.
 */
export async function verifyPreviewManifest(snapshot: PreviewSnapshot): Promise<PreviewIntegrity> {
  const diagnostics = [...snapshot.diagnostics];
  const operation = snapshot.operation;
  let manifest: PreviewManifest | undefined;
  const finish = (): PreviewIntegrity => {
    try { operation.check('manifest.json'); } catch (error) {
      if (!(error instanceof PreviewOperationError)) throw error;
      const diagnostic = operationDiagnostic(error.issue);
      if (!diagnostics.some(item => item.code === diagnostic.code && item.path === diagnostic.path)) diagnostics.push(diagnostic);
    }
    return Object.freeze({ status: diagnostics.length ? 'invalid' : 'valid', manifest, diagnostics: freezeDiagnostics(diagnostics) });
  };
  try {
    operation.check('manifest.json');
    const manifestEntry = snapshot.getEntry('manifest.json');
    if (!manifestEntry) {
      diagnostics.push({ code: 'MISSING_PREVIEW_MANIFEST', path: 'manifest.json', message: 'The preview manifest is missing.' });
      return finish();
    }
    const manifestBytes = snapshot.readRaw('manifest.json');
    if (manifestBytes === undefined) {
      diagnostics.push({ code: 'UNREADABLE_PREVIEW_MANIFEST', path: 'manifest.json', message: 'The preview manifest could not be read.' });
      return finish();
    }

    let raw: unknown;
    try {
      raw = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(manifestBytes));
    } catch {
      diagnostics.push({ code: 'INVALID_PREVIEW_MANIFEST', path: 'manifest.json', message: 'The preview manifest must contain valid UTF-8 JSON.' });
      return finish();
    }
    if (!isRecord(raw) || raw.schemaVersion === undefined) {
      diagnostics.push({ code: 'INVALID_PREVIEW_MANIFEST', path: 'manifest.json', message: 'The preview manifest must declare its schema.' });
      return finish();
    }
    if (raw.schemaVersion !== 2) {
      diagnostics.push({ code: 'UNSUPPORTED_PREVIEW_MANIFEST_SCHEMA', path: 'manifest.json', message: 'Only preview manifest schema 2 is supported.' });
      return finish();
    }
    operation.check('manifest.json');
    const source = raw.source;
    const generator = raw.generator;
    if (!isRecord(source) || typeof source.path !== 'string' || !isDigest(source.sha256) || !isSize(source.sizeBytes)
      || !isRecord(generator) || typeof generator.helperVersion !== 'string' || typeof generator.vendorRevision !== 'string'
      || !isSize(generator.formatVersion) || !isDigest(generator.configurationSha256) || !Array.isArray(raw.files)) {
      diagnostics.push({ code: 'INVALID_PREVIEW_MANIFEST', path: 'manifest.json', message: 'The preview manifest has malformed provenance or inventory fields.' });
      return finish();
    }
    operation.checkFileCount(raw.files.length + 1, 'manifest.json');
    let invalidEntries = false;
    for (const file of raw.files) {
      operation.check('manifest.json');
      if (!isRecord(file) || typeof file.path !== 'string' || !isSize(file.sizeBytes) || !isDigest(file.sha256)) {
        invalidEntries = true;
        diagnostics.push({ code: 'INVALID_MANIFEST_ENTRY', path: isRecord(file) && typeof file.path === 'string' ? file.path : 'manifest.json',
          message: 'Every inventoried file needs a path, nonnegative safe integer size and SHA-256 digest.' });
      }
    }
    if (invalidEntries) return finish();
    freezeJson(raw, operation);
    manifest = raw as unknown as PreviewManifest;

    const declared = indexPreviewEntries(manifest.files, operation);
    diagnostics.push(...declared.diagnostics);
    const filesByPath = new Map(manifest.files.map(file => [file.path, file]));
    const declaredPaths = new Set(declared.entries.map(entry => entry.path));
    for (const observed of snapshot.entries) {
      operation.check('manifest.json');
      if (observed.path !== 'manifest.json' && !declaredPaths.has(observed.path)) {
        diagnostics.push({ code: 'UNDECLARED_PREVIEW_ENTRY', path: observed.path, message: 'An observed preview entry is not declared by the manifest.' });
      }
    }
    for (const entry of declared.entries) {
      const path = entry.path;
      operation.check(path);
      if (path.toUpperCase() === 'MANIFEST.JSON') {
        diagnostics.push({ code: 'INVALID_MANIFEST_ENTRY', path, message: 'The manifest must not inventory itself.' });
        continue;
      }
      const observed = snapshot.getEntry(path);
      if (!observed) {
        diagnostics.push({ code: 'MISSING_PREVIEW_ENTRY', path, message: 'A declared preview entry is missing from the observed inventory.' });
        continue;
      }
      const original = snapshot.readRaw(path);
      if (original === undefined) {
        diagnostics.push({ code: 'UNREADABLE_PREVIEW_ENTRY', path, message: 'A declared preview entry could not supply readable bytes.' });
        continue;
      }
      const file = filesByPath.get(entry.supplierPath)!;
      if (original.byteLength !== file.sizeBytes) {
        diagnostics.push({ code: 'PREVIEW_SIZE_MISMATCH', path, message: 'The captured byte size differs from the manifest declaration.' });
      }
      try {
        const digest = new Uint8Array(await operation.wait(() => globalThis.crypto.subtle.digest('SHA-256', new Uint8Array(original).buffer), path));
        const sha256 = Array.from(digest, value => value.toString(16).padStart(2, '0')).join('');
        if (sha256 !== file.sha256.toLowerCase()) {
          diagnostics.push({ code: 'PREVIEW_HASH_MISMATCH', path, message: 'The captured SHA-256 differs from the manifest declaration.' });
        }
      } catch (error) {
        if (error instanceof PreviewOperationError) return finish();
        diagnostics.push({ code: 'PREVIEW_HASH_FAILED', path, message: 'SHA-256 verification is unavailable for the captured preview entry.' });
      }
    }
    return finish();
  } catch (error) {
    if (!(error instanceof PreviewOperationError)) throw error;
    return finish();
  }
}

function operationDiagnostic(issue: ParseError): PreviewDiagnostic {
  return { code: issue.code ?? 'INTERNAL_ERROR', path: issue.location?.path ?? '', message: issue.message };
}
