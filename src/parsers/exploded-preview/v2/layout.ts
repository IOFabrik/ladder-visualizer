import { canonicalPreviewPath, type PreviewDiagnostic, type PreviewSnapshot, type PreviewSourceEntry } from '../inventory';
import { PreviewOperationError, type PreviewOperation } from '../operation';

/** Physical routes from the pinned producer's L5xDefaultConfig; no XML semantics. */
export const V2_LAYOUT = {
  root: 'RSLogix5000Content',
  files: {
    'manifest.json': 'manifest',
    '.gitattributes': 'attributes',
    'RSLogix5000Content/export-options.yaml': 'options',
    'RSLogix5000Content/RSLogix5000Content.xml': 'skeleton',
  },
  collections: {
    DataTypes: { kind: 'flat' },
    Modules: { kind: 'flat' },
    AddOnInstructionDefinitions: { kind: 'owner', owner: 'aoi', children: { Routines: 'routines' } },
    AlarmDefinitions: { kind: 'flat' },
    Tags: { kind: 'flat' },
    Programs: { kind: 'owner', owner: 'program', children: { Tags: 'collection', Routines: 'routines' } },
    Tasks: { kind: 'flat' },
    Trends: { kind: 'flat' },
    DataLogs: { kind: 'flat' },
  },
} as const;

type Collection = keyof typeof V2_LAYOUT.collections;
type Role = typeof V2_LAYOUT.files[keyof typeof V2_LAYOUT.files]
  | 'collection' | 'descriptor' | 'routine' | 'structured-text' | 'unsupported';

export interface PreviewLayoutEntry {
  readonly path: string;
  readonly role: Role;
  readonly collection?: Collection | 'Routines';
  /** Physical owner directory; matching its descriptor/name belongs to the owner reader. */
  readonly owner?: { readonly kind: 'program' | 'aoi'; readonly directory: string };
}
export interface PreviewLayoutDiagnostic extends PreviewDiagnostic { readonly directory?: string }
export interface PreviewV2Options {
  readonly schemaVersion: 2;
  readonly serializationFormat: 'Xml';
  readonly xmlAttributePerLine: false;
  readonly omitExportDate: true;
  readonly unsafeSkipDependencyCheck: false;
}
export interface PreviewLayout {
  readonly available: boolean;
  readonly entries: readonly PreviewLayoutEntry[];
  readonly options?: PreviewV2Options;
  readonly diagnostics: readonly PreviewLayoutDiagnostic[];
}

export const optionsPath = Object.keys(V2_LAYOUT.files).find(path => V2_LAYOUT.files[path as keyof typeof V2_LAYOUT.files] === 'options')!;
const namedKey = <T extends object>(map: T, name: string): keyof T | undefined =>
  (Object.keys(map) as Array<keyof T>).find(key => String(key).toUpperCase() === name.toUpperCase());

export function classifyPath(path: string): { entry: PreviewLayoutEntry; diagnostic?: PreviewLayoutDiagnostic } {
  const metadata = namedKey(V2_LAYOUT.files, path);
  if (metadata) return { entry: { path, role: V2_LAYOUT.files[metadata] } };
  const parts = path.split('/');
  const directory = parts.slice(0, -1).join('/');
  const unsupported = (unknownDirectory?: string) => ({ entry: { path, role: 'unsupported' as const }, diagnostic: {
    code: unknownDirectory === undefined ? 'UNSUPPORTED_PREVIEW_ROUTE' : 'UNSUPPORTED_PREVIEW_DIRECTORY',
    path, directory: unknownDirectory ?? directory,
    message: 'The entry is outside the supported v2 XML split layout.',
  } });
  if (parts[0].toUpperCase() !== V2_LAYOUT.root.toUpperCase()) return unsupported(parts.length > 1 ? parts[0] : undefined);
  const collection = namedKey(V2_LAYOUT.collections, parts[1] ?? '');
  if (!collection) return unsupported(parts.length > 2 ? parts.slice(0, 2).join('/') : undefined);
  const route = V2_LAYOUT.collections[collection];
  const xml = /\.xml$/i.test(parts[parts.length - 1]);
  if (route.kind === 'flat') return parts.length === 3 && xml
    ? { entry: { path, role: 'collection', collection } } : unsupported();
  if (parts.length < 4) return unsupported();
  const owner = Object.freeze({ kind: route.owner, directory: parts.slice(0, 3).join('/') });
  if (parts.length === 4) return xml ? { entry: { path, role: 'descriptor', collection, owner } } : unsupported();
  const children: Readonly<Record<string, 'collection' | 'routines'>> = route.children;
  const child = namedKey(children, parts[3]);
  if (!child) return unsupported(parts.slice(0, 4).join('/'));
  if (parts.length !== 5) return unsupported();
  const childRole = children[child];
  if (childRole === 'collection' && xml) return { entry: { path, role: 'collection', collection: 'Tags', owner } };
  if (childRole === 'routines' && (xml || /\.st$/i.test(parts[4]))) {
    return { entry: { path, role: xml ? 'routine' : 'structured-text', collection: 'Routines', owner } };
  }
  return unsupported();
}

/** Only the producer's flat scalar profile, not a general YAML decoder. */
function parseOptions(bytes: Uint8Array, operation: PreviewOperation, path: string): Record<string, string> | undefined {
  const fields: Record<string, string> = Object.create(null);
  const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  let indentation: number | undefined;
  let started = false;
  let ended = false;
  for (const line of text.split(/\r\n|\r|\n/)) {
    operation.check(path);
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    if (trimmed === '---' && !started && Object.keys(fields).length === 0) { started = true; continue; }
    if (trimmed === '...' && !ended) { ended = true; continue; }
    if (ended) return undefined;
    const match = /^( *)([a-z_]+)[ \t]*:[ \t]*(.*)$/.exec(line);
    if (!match || (indentation !== undefined && indentation !== match[1].length)) return undefined;
    indentation = match[1].length;
    const [, , key] = match;
    if (key in fields) return undefined;
    let value = match[3].trim();
    if (value.startsWith('"') || value.startsWith("'")) {
      const close = value.indexOf(value[0], 1);
      if (close < 0) return undefined;
      const suffix = value.slice(close + 1);
      if (suffix && !/^[ \t]+(?:#.*)?$/.test(suffix)) return undefined;
      value = value.slice(1, close);
      // Escaped/compound YAML scalars are outside this deliberately small profile.
      if (value.includes('\\')) return undefined;
    } else {
      // A '#' without separating whitespace is scalar content, not a comment.
      const comment = value.search(/[ \t]#/);
      if (comment >= 0) value = value.slice(0, comment).trimEnd();
    }
    if (!value) return undefined;
    fields[key] = value;
    started = true;
  }
  return Object.keys(fields).length === 0 ? undefined : fields;
}

export function readPreviewV2Options(
  bytes: Uint8Array | undefined, operation: PreviewOperation, path: string, diagnostics: PreviewLayoutDiagnostic[],
): PreviewV2Options | undefined {
  const fail = (code: string, message: string) => { diagnostics.push({ code, path, message }); return undefined; };
  if (!bytes) return fail('UNREADABLE_PREVIEW_OPTIONS', 'The export options could not be read.');
  let fields: Record<string, string> | undefined;
  try { fields = parseOptions(bytes, operation, path); }
  catch (error) {
    if (error instanceof PreviewOperationError) throw error;
    return fail('MALFORMED_PREVIEW_OPTIONS', 'The export options require a UTF-8 flat scalar mapping.');
  }
  if (!fields) return fail('MALFORMED_PREVIEW_OPTIONS', 'The export options require a complete flat scalar mapping.');
  if (fields.schema_version === undefined) return fail('UNSUPPORTED_PREVIEW_LAYOUT_VERSION', 'Unstamped export options use the unsupported legacy layout.');
  if (!/^\d+$/.test(fields.schema_version)) return fail('MALFORMED_PREVIEW_OPTIONS', 'The layout schema version must be an integer.');
  if (fields.schema_version !== '2') return fail('UNSUPPORTED_PREVIEW_LAYOUT_VERSION', 'Only export options layout schema version 2 is supported.');
  const keys = ['schema_version', 'serialization_format', 'xml_attribute_per_line', 'omit_export_date', 'unsafe_skip_dependency_check'];
  if (keys.some(key => fields![key] === undefined)) return fail('MALFORMED_PREVIEW_OPTIONS', 'The export options are incomplete.');
  if (fields.serialization_format !== 'Xml') return fail('UNSUPPORTED_PREVIEW_SERIALIZATION', 'Only XML serialization is supported.');
  const booleans = keys.slice(2).map(key => fields![key].toLowerCase());
  if (booleans.some(value => value !== 'true' && value !== 'false')) return fail('MALFORMED_PREVIEW_OPTIONS', 'Export option flags must be boolean scalars.');
  if (Object.keys(fields).some(key => !keys.includes(key)) || booleans.join(',') !== 'false,true,false') {
    return fail('UNSUPPORTED_PREVIEW_OPTIONS', 'Only the default v2 XML split settings are supported.');
  }
  return Object.freeze({ schemaVersion: 2, serializationFormat: 'Xml', xmlAttributePerLine: false,
    omitExportDate: true, unsafeSkipDependencyCheck: false });
}

/** Classify captured paths and options only. The operation owner completes/disposes later. */
export function classifyPreviewLayout(snapshot: PreviewSnapshot, declared: readonly PreviewSourceEntry[] = []): PreviewLayout {
  const entries: PreviewLayoutEntry[] = [];
  const diagnostics: PreviewLayoutDiagnostic[] = [];
  let options: PreviewV2Options | undefined;
  try {
    snapshot.operation.check();
    const paths = new Set(snapshot.entries.map(entry => entry.path));
    for (const entry of declared) {
      const path = canonicalPreviewPath(entry.path);
      if (path) paths.add(path);
    }
    for (const path of paths) {
      snapshot.operation.check(path);
      const classified = classifyPath(path);
      entries.push(Object.freeze(classified.entry));
      if (classified.diagnostic) diagnostics.push(classified.diagnostic);
    }
    const observedOptions = entries.find(entry => entry.role === 'options');
    if (observedOptions) {
      options = readPreviewV2Options(snapshot.readRaw(observedOptions.path), snapshot.operation, observedOptions.path, diagnostics);
    } else diagnostics.push({ code: 'MISSING_PREVIEW_OPTIONS', path: optionsPath, message: 'The v2 layout requires export-options.yaml.' });
    snapshot.operation.check();
  } catch (error) {
    if (!(error instanceof PreviewOperationError)) throw error;
    diagnostics.push({ code: error.issue.code ?? 'PREVIEW_OPERATION_FAILED', path: error.issue.location?.path ?? '', message: error.issue.message });
  }
  return Object.freeze({ available: options !== undefined && !snapshot.operation.failure
      && diagnostics.every(issue => issue.code === 'UNSUPPORTED_PREVIEW_ROUTE' || issue.code === 'UNSUPPORTED_PREVIEW_DIRECTORY'),
    entries: Object.freeze(entries), ...(options ? { options } : {}),
    diagnostics: Object.freeze(diagnostics.map(diagnostic => Object.freeze(diagnostic))),
  });
}
