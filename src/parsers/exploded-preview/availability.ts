import type { PlcDocument, PlcSourceLookup } from '../../types/normalized';
import type { ParseResult } from '../parser-interface';
import { canonicalPreviewPath, type PreviewDiagnostic, type PreviewIntegrity, type PreviewSnapshot } from './inventory';
import type { PreviewLayout } from './v2/layout';

/** Interpretation belongs to one captured physical file; originals retain snapshot read states. */
export interface PreviewFileAvailability {
  readonly path: string;
  readonly state: 'available' | 'partial' | 'unavailable';
  readonly diagnostics: readonly PreviewDiagnostic[];
}

function pathsOf(snapshot: PreviewSnapshot, integrity: PreviewIntegrity): string[] {
  const paths = new Set(snapshot.entries.map(entry => entry.path));
  for (const entry of integrity.manifest?.files ?? []) {
    const path = canonicalPreviewPath(entry.path);
    if (path) paths.add(path);
  }
  return [...paths].sort();
}

function fileAvailability(path: string, unavailable: boolean, notices: readonly PreviewDiagnostic[]): PreviewFileAvailability {
  const unique = [...new Map(notices.map(issue => [JSON.stringify([issue.code, issue.path, issue.message]), issue])).values()];
  if (unavailable && !unique.length) unique.push({ code: 'PREVIEW_CONTEXT_UNAVAILABLE', path,
    message: 'This file cannot be interpreted with the available controller and owner context. Use Raw to inspect readable originals.' });
  return Object.freeze({ path, state: unavailable ? 'unavailable' : unique.length ? 'partial' : 'available',
    diagnostics: Object.freeze(unique.map(issue => Object.freeze(issue))) });
}

/** Terminal failures retain a bounded inventory and raw bytes without doing more interpretation work. */
export function unavailablePreviewFiles(snapshot: PreviewSnapshot, integrity: PreviewIntegrity,
  diagnostics: readonly PreviewDiagnostic[]): readonly PreviewFileAvailability[] {
  const notices = new Map<string, PreviewDiagnostic[]>();
  for (const issue of diagnostics) {
    const items = notices.get(issue.path) ?? [];
    items.push(issue); notices.set(issue.path, items);
  }
  return Object.freeze(pathsOf(snapshot, integrity).map(path => fileAvailability(path, true,
    [...notices.get(path) ?? [], ...notices.get('') ?? []])));
}

export function previewFileAvailability(snapshot: PreviewSnapshot, integrity: PreviewIntegrity, layout: PreviewLayout,
  result: ParseResult<PlcDocument>, lookup: PlcSourceLookup, diagnostics: readonly PreviewDiagnostic[]): readonly PreviewFileAvailability[] {
  const check = (path?: string) => snapshot.operation.check(path);
  check();
  const paths = pathsOf(snapshot, integrity), knownPaths = new Set(paths);
  const roles = new Map(layout.entries.map(entry => [entry.path, entry.role]));
  const notices = new Map<string, PreviewDiagnostic[]>();
  const add = (issue: PreviewDiagnostic) => {
    check(issue.path);
    const items = notices.get(issue.path) ?? [];
    items.push(issue); notices.set(issue.path, items);
  };
  for (const issue of diagnostics) add(issue);
  for (const warning of result.warnings ?? []) {
    check();
    let location = warning.location?.path ?? '';
    while (location) {
      check();
      const physical = knownPaths.has(location) ? [location] : lookup.resolveSource(location).map(origin => origin.filePath);
      if (physical.length) {
        for (const path of new Set(physical)) add({ code: warning.code ?? 'PARTIAL_PREVIEW_CONTENT', path, message: warning.message });
        break;
      }
      const parent = location.lastIndexOf('/');
      location = parent > 0 ? location.slice(0, parent) : '';
    }
  }
  // Resolve every preserved fragment once, rather than once for every physical file.
  for (const fragment of result.data?.fragments ?? []) {
    check();
    if (fragment.reason === 'source-representation') continue;
    for (const origin of lookup.resolveSource(fragment.path)) add({ code: 'PREVIEW_PRESERVED_CONTENT', path: origin.filePath,
      message: fragment.reason === 'protected' ? 'Protected content is retained for Raw inspection.' : 'Unmodeled source content is retained for Raw inspection.' });
  }
  const controller = result.data?.resources.find(resource => resource.kind === 'controller');
  const unresolved = new Set<string>();
  if (controller?.kind === 'controller') for (const type of controller.data.dataTypeCatalog ?? []) {
    check();
    if (type.resolution === 'Unresolved' || type.resolution === 'Conflict') unresolved.add(type.name);
  }
  const bodies = new Set<string>();
  for (const element of result.data?.sourceElements ?? []) {
    check();
    if (['RLLContent', 'STContent', 'FBDContent'].includes(element.name)) bodies.add(`${element.parentPath}/${element.name}`);
  }
  const files = paths.map(path => {
    check(path);
    const owners = lookup.ownersOf(path), role = roles.get(path);
    const unavailable = !result.success || snapshot.getEntry(path)?.state !== 'captured' || role === 'unsupported'
      || !['manifest', 'attributes', 'options'].includes(role ?? '') && !owners.length;
    for (const resource of owners) {
      check(path);
      if (resource.kind === 'routine') {
        if (!['RLL', 'ST', 'FBD'].includes(resource.data.type)) add({ code: 'PREVIEW_RAW_ROUTINE_CONTENT', path,
          message: `Routine ${resource.data.name} has ${resource.data.type} content that requires Raw inspection.` });
        else if (!bodies.has(`${resource.sourcePath}/${resource.data.type}Content`)) add({ code: 'PREVIEW_ROUTINE_BODY_UNAVAILABLE', path,
          message: `No ${resource.data.type} body was exported for routine ${resource.data.name}. Routine fields remain inspectable. Use Raw to inspect this file.` });
        for (const issue of resource.data.fbd?.diagnostics ?? []) add({ code: issue.code, path, message: issue.message });
        for (const rung of resource.data.rungs) {
          check(path);
          for (const issue of rung.diagnostics ?? []) add({ code: issue.code, path, message: issue.message });
        }
      }
      if (resource.kind === 'tag' && unresolved.has(resource.data.dataType)) add({ code: 'PREVIEW_MISSING_TYPE_DEFINITION', path,
        message: `The definition of ${resource.data.dataType} is unavailable. Supported tag fields remain inspectable.` });
    }
    return fileAvailability(path, unavailable, notices.get(path) ?? []);
  });
  check();
  return Object.freeze(files);
}
