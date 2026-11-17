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

export function previewFileAvailability(snapshot: PreviewSnapshot, integrity: PreviewIntegrity, layout: PreviewLayout,
  result: ParseResult<PlcDocument>, lookup: PlcSourceLookup, diagnostics: readonly PreviewDiagnostic[]): readonly PreviewFileAvailability[] {
  const paths = new Set(snapshot.entries.map(entry => entry.path));
  for (const entry of integrity.manifest?.files ?? []) {
    const path = canonicalPreviewPath(entry.path);
    if (path) paths.add(path);
  }
  const document = result.data;
  const controller = document?.resources.find(resource => resource.kind === 'controller');
  const unresolved = new Set(controller?.kind === 'controller'
    ? controller.data.dataTypeCatalog?.filter(type => type.resolution === 'Unresolved' || type.resolution === 'Conflict').map(type => type.name) : []);
  return Object.freeze([...paths].sort().map(path => {
    const notices = diagnostics.filter(issue => issue.path === path);
    const owners = lookup.ownersOf(path);
    const role = layout.entries.find(entry => entry.path === path)?.role;
    const unavailable = !result.success || snapshot.readRaw(path) === undefined || role === 'unsupported'
      || !['manifest', 'attributes', 'options'].includes(role ?? '') && !owners.length;
    if (unavailable && !notices.length) notices.push({ code: 'PREVIEW_CONTEXT_UNAVAILABLE', path,
      message: 'This file cannot be interpreted with the available controller and owner context. Use Raw to inspect readable originals.' });
    for (const resource of owners) {
      if (resource.kind === 'routine') {
        if (!['RLL', 'ST', 'FBD'].includes(resource.data.type)) notices.push({ code: 'PREVIEW_RAW_ROUTINE_CONTENT', path,
          message: `Routine ${resource.data.name} has ${resource.data.type} content that requires Raw inspection.` });
        for (const issue of resource.data.fbd?.diagnostics ?? []) notices.push({ code: issue.code, path, message: issue.message });
      }
      if (resource.kind === 'tag' && unresolved.has(resource.data.dataType)) notices.push({ code: 'PREVIEW_MISSING_TYPE_DEFINITION', path,
        message: `The definition of ${resource.data.dataType} is unavailable. Supported tag fields remain inspectable.` });
    }
    for (const fragment of document?.fragments ?? []) {
      if (fragment.reason === 'source-representation') continue;
      if (lookup.resolveSource(fragment.path).some(origin => origin.filePath === path)) notices.push({ code: 'PREVIEW_PRESERVED_CONTENT', path,
        message: fragment.reason === 'protected' ? 'Protected content is retained for Raw inspection.' : 'Unmodeled source content is retained for Raw inspection.' });
    }
    const unique = [...new Map(notices.map(issue => [JSON.stringify([issue.code, issue.path, issue.message]), issue])).values()];
    return Object.freeze({ path, state: unavailable ? 'unavailable' as const : unique.length ? 'partial' as const : 'available' as const,
      diagnostics: Object.freeze(unique.map(issue => Object.freeze(issue))) });
  }));
}
