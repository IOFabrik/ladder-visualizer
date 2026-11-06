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

/**
 * Validate the complete inventory before I/O, then retain private copies of safely
 * readable originals. Public paths use slashes and preserve case. Adapters receive
 * the validated original path, so backslash-bearing supplier keys remain usable.
 * Unsafe or ambiguous entries never reach the adapter; independent safe files do.
 */
export async function capturePreviewSnapshot(source: PreviewSource): Promise<PreviewSnapshot> {
  const diagnostics: PreviewDiagnostic[] = [];
  const candidates: Array<{ path: string; supplierPath: string; sizeBytes: number; key: string }> = [];
  const byCase = new Map<string, typeof candidates>();
  for (const entry of source.entries) {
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

  const entries: PreviewSnapshotEntry[] = [];
  const captured = new Map<string, Uint8Array>();
  const readBytes = source.readBytes.bind(source);
  for (const entry of candidates.sort((left, right) => comparePaths(left.path, right.path))) {
    if (rejected.has(entry.key)) continue;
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
    diagnostics: Object.freeze(diagnostics.sort((left, right) =>
      comparePaths(left.path, right.path) || comparePaths(left.code, right.code)).map(item => Object.freeze(item))),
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
