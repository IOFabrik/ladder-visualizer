import type { PreviewOperation } from './operation';

/** One observed file. Unverified size hints may reject before I/O; actual bytes are charged separately. */
export interface PreviewSourceEntry {
  readonly path: string;
  readonly sizeBytes: number;
}

export interface PreviewDiagnostic {
  readonly code: string;
  /** Canonical relative path, or the rejected original spelling for an unsafe path. */
  readonly path: string;
  readonly message: string;
}

/** Files that one operation has already read, by canonical path. */
export interface PreviewSnapshot {
  readonly operation: PreviewOperation;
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

export interface PreviewFile extends PreviewSourceEntry {
  /** The spelling that the source knows. `path` is canonical. */
  readonly supplierPath: string;
}
export interface PreviewInventory {
  /** The files without a diagnostic, in path order. */
  readonly files: ReadonlyMap<string, PreviewFile>;
  readonly diagnostics: readonly PreviewDiagnostic[];
}

const inventories = new WeakMap<readonly PreviewSourceEntry[], PreviewInventory>();
/** Check the file list of a revision once. Every later read of that revision uses the same result. */
export function previewInventory(entries: readonly PreviewSourceEntry[], operation: PreviewOperation): PreviewInventory {
  operation.checkFileCount(entries.length);
  let inventory = inventories.get(entries);
  if (!inventory) inventories.set(entries, inventory = checkEntries(entries, operation));
  return inventory;
}

const comparePaths = (left: string, right: string) => left < right ? -1 : left > right ? 1 : 0;

/** Check and order the supplied paths. This never performs I/O. */
function checkEntries(sourceEntries: readonly PreviewSourceEntry[], operation: PreviewOperation): PreviewInventory {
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

  return { files: new Map(candidates.filter(entry => !rejected.has(entry.key))
    .sort((left, right) => comparePaths(left.path, right.path))
    .map(({ path, supplierPath, sizeBytes }) => [path, { path, supplierPath, sizeBytes }])), diagnostics };
}
