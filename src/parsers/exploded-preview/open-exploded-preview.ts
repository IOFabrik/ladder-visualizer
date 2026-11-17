import type { PlcDocument, PlcSourceLookup } from '../../types/normalized';
import { buildDocument } from '../l5x/build-document';
import { createFailureResult, type ParseResult } from '../parser-interface';
import { createParseError } from '../parse-error';
import {
  capturePreviewSnapshot, verifyPreviewManifest,
  type PreviewDiagnostic, type PreviewIntegrity, type PreviewSnapshot, type PreviewSnapshotEntry, type PreviewSource,
} from './inventory';
import { createPreviewOperation, PreviewOperationError, type PreviewOperationOptions } from './operation';
import { rebasePreviewSource } from './rebase-source';
import { readController, type PreviewController } from './v2/controller';
import { classifyPreviewLayout, type PreviewLayout } from './v2/layout';
import type { PreviewFileOrigin } from './v2/shared/read-xml-collection';
import { createPreviewSourceLookup, emptySourceLookup } from './source-lookup';
import { previewFileAvailability, unavailablePreviewFiles, type PreviewFileAvailability } from './availability';

export type { PreviewFileAvailability } from './availability';

export type OpenExplodedPreviewOptions = PreviewOperationOptions;
export interface ExplodedPreviewRevision extends PlcSourceLookup {
  readonly format: 'exploded-preview';
  readonly parseResult: ParseResult<PlcDocument>;
  readonly integrity: PreviewIntegrity;
  readonly layout: PreviewLayout;
  readonly entries: readonly PreviewSnapshotEntry[];
  readonly diagnostics: readonly PreviewDiagnostic[];
  readonly availability: readonly PreviewFileAvailability[];
  /** Returns a fresh copy of this revision's original bytes, including on failure. */
  readRaw(path: string): Uint8Array | undefined;
}

/** Private retained evidence for later resolvers; never exported from the package entry point. */
export const openedPreviewStates = new WeakMap<ExplodedPreviewRevision, {
  snapshot: PreviewSnapshot;
  assembly?: PreviewController;
  origins?: ReadonlyMap<string, PreviewFileOrigin>;
}>();

/** Open one immutable revision; all asynchronous and synchronous phases share one budget. */
export async function openExplodedPreview(source: PreviewSource, options?: OpenExplodedPreviewOptions): Promise<ExplodedPreviewRevision> {
  const started = performance.now(), operation = createPreviewOperation(options);
  try {
    const snapshot = await capturePreviewSnapshot(source, operation);
    const integrity = await verifyPreviewManifest(snapshot);
    const layout = classifyPreviewLayout(snapshot, integrity.manifest?.files);
    const diagnostics = [...integrity.diagnostics, ...layout.diagnostics];
    let parseResult: ParseResult<PlcDocument> | undefined;
    let assembly: PreviewController | undefined;
    let origins: ReadonlyMap<string, PreviewFileOrigin> | undefined;
    let lookup = emptySourceLookup;
    try {
      operation.check();
      const locallyUnavailable = new Set(['PREVIEW_READ_FAILED', 'UNREADABLE_PREVIEW_ENTRY', 'MISSING_PREVIEW_ENTRY']);
      // Unknown file bytes do not certify integrity. They can coexist with
      // independently hash-verified files when the manifest/provenance is intact.
      const trustedFiles = integrity.manifest && integrity.diagnostics.every(issue => locallyUnavailable.has(issue.code));
      if ((integrity.status === 'valid' || trustedFiles) && layout.available) {
        assembly = readController(snapshot, layout);
        diagnostics.push(...assembly.diagnostics);
        if (assembly.available) {
          for (const entry of layout.entries) {
            operation.check(entry.path);
            if (['skeleton', 'collection', 'descriptor', 'routine', 'structured-text'].includes(entry.role)
              && !assembly.files.has(entry.path) && !assembly.sidecars.has(entry.path)) diagnostics.push({ code: 'UNSUPPORTED_PREVIEW_RECONSTRUCTION', path: entry.path,
              message: 'This project entry does not yet have a supported reconstruction reader.' });
          }
          {
            const logical = rebasePreviewSource(snapshot, assembly);
            origins = logical.origins;
            parseResult = buildDocument(logical.decoded, operation.options, path => {
              const origin = origins!.get(path)!;
              if ('kind' in origin) throw new Error('An XML routine requires its physical XML source.');
              return { content: assembly!.files.get(origin.path)!.content, sourcePath: origin.sourceElement.sourcePath };
            });
            if (parseResult.success && parseResult.data) lookup = createPreviewSourceLookup(parseResult.data, origins, snapshot);
          }
        }
      }
      operation.check();
    } catch (error) {
      if (!(error instanceof PreviewOperationError)) throw error;
      // The shared builder may already have reported the same terminal guard.
      if (!parseResult?.errors?.some(issue => issue.code === error.issue.code)) diagnostics.push({
        code: error.issue.code ?? 'PREVIEW_OPERATION_FAILED', path: error.issue.location?.path ?? '', message: error.issue.message });
    }
    if (parseResult && !parseResult.success) {
      for (const error of parseResult.errors ?? []) diagnostics.push({ code: error.code ?? 'INVALID_PREVIEW_DOCUMENT',
        path: origins?.get((error.location?.path ?? '').replace(/\/@[^/]+$/, ''))?.path
          ?? layout.entries.find(entry => entry.role === 'skeleton')?.path ?? '', message: error.message });
    }
    const freezeIssues = (items: readonly PreviewDiagnostic[]) => Object.freeze([...new Map(items.map(issue => [JSON.stringify([issue.code, issue.path, issue.message]), issue])).values()]
      .sort((left, right) => left.path < right.path ? -1 : left.path > right.path ? 1 : left.code < right.code ? -1 : left.code > right.code ? 1 : 0)
      .map(issue => Object.freeze(issue)));
    let issues = freezeIssues(diagnostics);
    if (snapshot.operation.failure || !parseResult) parseResult = createFailureResult(issues.map(issue =>
      createParseError(issue.message, { code: issue.code, location: { path: issue.path } })));
    if (parseResult.success && issues.length) parseResult = { ...parseResult, status: 'partial', warnings: [
      ...parseResult.warnings ?? [], ...issues.map(issue => ({ code: issue.code, message: issue.message, location: { path: issue.path } })),
    ] };
    let availability: readonly PreviewFileAvailability[];
    try {
      availability = parseResult.success ? previewFileAvailability(snapshot, integrity, layout, parseResult, lookup, issues)
        : unavailablePreviewFiles(snapshot, integrity, issues);
    } catch (error) {
      if (!(error instanceof PreviewOperationError)) throw error;
      issues = freezeIssues([...issues, { code: error.issue.code ?? 'PREVIEW_OPERATION_FAILED',
        path: error.issue.location?.path ?? '', message: error.issue.message }]);
      parseResult = createFailureResult(issues.map(issue => createParseError(issue.message,
        { code: issue.code, location: { path: issue.path } })));
      lookup = emptySourceLookup;
      availability = unavailablePreviewFiles(snapshot, integrity, issues);
    }
    parseResult = { ...parseResult, parseTimeMs: performance.now() - started };
    const revision = Object.freeze({ format: 'exploded-preview' as const, parseResult, integrity, layout, entries: snapshot.entries, diagnostics: issues,
      availability, readRaw: snapshot.readRaw, ...(parseResult.success ? lookup : emptySourceLookup) });
    openedPreviewStates.set(revision, { snapshot, ...(assembly ? { assembly } : {}), ...(origins ? { origins } : {}) });
    return revision;
  } finally { operation.dispose(); }
}
