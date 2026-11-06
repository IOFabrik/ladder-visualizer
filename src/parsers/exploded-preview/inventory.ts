/** One observed file beneath a preview root; size is supplier metadata, not verified evidence. */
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
function indexPreviewEntries(sourceEntries: readonly PreviewSourceEntry[]) {
  const diagnostics: PreviewDiagnostic[] = [];
  const candidates: Array<{ path: string; supplierPath: string; sizeBytes: number; key: string }> = [];
  const byCase = new Map<string, typeof candidates>();
  for (const entry of sourceEntries) {
    const supplierPath = entry.path;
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
    if (group.length > 1) {
      rejected.add(key);
      for (const entry of group) diagnostics.push({ code: 'PREVIEW_PATH_COLLISION', path: entry.path,
        message: 'Duplicate or case-colliding preview paths cannot be captured unambiguously.' });
    }
  }
  // Treat path prefixes case-insensitively too: a file cannot also be a directory.
  const conflicting = new Set<string>();
  for (const key of byCase.keys()) {
    const parts = key.split('/');
    for (let length = 1; length < parts.length; length++) {
      const parent = parts.slice(0, length).join('/');
      if (byCase.has(parent)) {
        conflicting.add(parent);
        conflicting.add(key);
      }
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
export async function capturePreviewSnapshot(source: PreviewSource): Promise<PreviewSnapshot> {
  const indexed = indexPreviewEntries(source.entries);
  const diagnostics = indexed.diagnostics;
  const entries: PreviewSnapshotEntry[] = [];
  const captured = new Map<string, Uint8Array>();
  const readBytes = source.readBytes.bind(source);
  for (const entry of indexed.entries) {
    const { path, sizeBytes } = entry;
    try {
      const bytes = await readBytes(entry.supplierPath);
      if (!(bytes instanceof Uint8Array)) throw new TypeError('Expected a byte array');
      // Buffer.slice() may alias the supplier. The Uint8Array constructor copies
      // the visible bytes of either a plain view or a Node/browser byte buffer.
      const owned = new Uint8Array(bytes);
      captured.set(path, owned);
      entries.push(Object.freeze({ path, sizeBytes, state: 'captured', capturedSizeBytes: owned.byteLength }));
    } catch {
      entries.push(Object.freeze({ path, sizeBytes, state: 'unreadable' }));
      diagnostics.push({ code: 'PREVIEW_READ_FAILED', path, message: 'The preview entry could not supply readable bytes.' });
    }
  }

  const byPath = new Map(entries.map(entry => [entry.path, entry]));
  return Object.freeze({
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

export interface PreviewManifestFile extends PreviewSourceEntry {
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
function freezeJson(root: object): void {
  const pending = [root];
  while (pending.length) {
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
  let manifest: PreviewManifest | undefined;
  const finish = (): PreviewIntegrity => Object.freeze({
    status: diagnostics.length ? 'invalid' : 'valid', manifest, diagnostics: freezeDiagnostics(diagnostics),
  });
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
  const source = raw.source;
  const generator = raw.generator;
  if (!isRecord(source) || typeof source.path !== 'string' || !isDigest(source.sha256) || !isSize(source.sizeBytes)
    || !isRecord(generator) || typeof generator.helperVersion !== 'string' || typeof generator.vendorRevision !== 'string'
    || !isSize(generator.formatVersion) || !isDigest(generator.configurationSha256) || !Array.isArray(raw.files)) {
    diagnostics.push({ code: 'INVALID_PREVIEW_MANIFEST', path: 'manifest.json', message: 'The preview manifest has malformed provenance or inventory fields.' });
    return finish();
  }
  let invalidEntries = false;
  for (const file of raw.files) {
    if (!isRecord(file) || typeof file.path !== 'string' || !isSize(file.sizeBytes) || !isDigest(file.sha256)) {
      invalidEntries = true;
      diagnostics.push({ code: 'INVALID_MANIFEST_ENTRY', path: isRecord(file) && typeof file.path === 'string' ? file.path : 'manifest.json',
        message: 'Every inventoried file needs a path, nonnegative safe integer size and SHA-256 digest.' });
    }
  }
  if (invalidEntries) return finish();
  freezeJson(raw);
  manifest = raw as unknown as PreviewManifest;

  const declared = indexPreviewEntries(manifest.files);
  diagnostics.push(...declared.diagnostics);
  const filesByPath = new Map(manifest.files.map(file => [file.path, file]));
  const declaredPaths = new Set(declared.entries.map(entry => entry.path));
  for (const observed of snapshot.entries) {
    if (observed.path !== 'manifest.json' && !declaredPaths.has(observed.path)) {
      diagnostics.push({ code: 'UNDECLARED_PREVIEW_ENTRY', path: observed.path, message: 'An observed preview entry is not declared by the manifest.' });
    }
  }
  for (const entry of declared.entries) {
    const path = entry.path;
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
      const digest = new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', new Uint8Array(original).buffer));
      const sha256 = Array.from(digest, value => value.toString(16).padStart(2, '0')).join('');
      if (sha256 !== file.sha256.toLowerCase()) {
        diagnostics.push({ code: 'PREVIEW_HASH_MISMATCH', path, message: 'The captured SHA-256 differs from the manifest declaration.' });
      }
    } catch {
      diagnostics.push({ code: 'PREVIEW_HASH_FAILED', path, message: 'SHA-256 verification is unavailable for the captured preview entry.' });
    }
  }
  return finish();
}
