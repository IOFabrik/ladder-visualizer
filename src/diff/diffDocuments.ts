import { parseDocumentString, type ParseOptions, type ParseResult } from '../parsers';
import type { PlcDocument } from '../types';
import { diffParsedDocuments, type ParsedDocumentDiff } from './diffParsedDocuments';
export type { DocumentComparisonLimit } from './diffParsedDocuments';

/** Absence must be established by the file loader, never inferred from a read failure. */
export type DocumentRevisionInput =
  | { state: 'present'; source: string }
  | { state: 'absent' }
  | { state: 'unavailable'; reason: string };

/** Parsing happens here so a result cannot accidentally describe another revision's text. */
export type DocumentRevision =
  | { state: 'present'; source: string; parseResult: ParseResult<PlcDocument> }
  | Exclude<DocumentRevisionInput, { state: 'present' }>;

export interface DocumentDiff extends ParsedDocumentDiff {
  oldRevision: DocumentRevision;
  newRevision: DocumentRevision;
  source: {
    status: 'identical' | 'different' | 'unavailable';
    fidelity: 'decoded-text';
  };
}

/**
 * Compare supported normalized fields and independently compare exact decoded L5X text.
 * Whitespace, line endings, comments, CDATA and attribute order remain significant.
 * Source differences never add typed changes or establish additional untyped edits.
 */
export function diffDocuments(
  oldInput: DocumentRevisionInput,
  newInput: DocumentRevisionInput,
  options?: ParseOptions,
): DocumentDiff {
  const resolve = (input: DocumentRevisionInput): DocumentRevision => input.state === 'present'
    ? { ...input, parseResult: parseDocumentString(input.source, 'l5x', options) }
    : input;
  const oldRevision = resolve(oldInput);
  const newRevision = resolve(newInput);
  const comparison = diffParsedDocuments(oldRevision, newRevision);
  comparison.coverage.limits.splice(1, 0, {
    code: 'SOURCE_TEXT_ONLY', message: 'Original source comparison preserves decoded text. It does not compare bytes, decode protected content or certify project equivalence.',
  });
  const status = oldRevision.state === 'unavailable' || newRevision.state === 'unavailable'
    ? 'unavailable'
    : oldRevision.state === 'absent' || newRevision.state === 'absent'
      ? oldRevision.state === newRevision.state ? 'identical' : 'different'
      : oldRevision.source === newRevision.source ? 'identical' : 'different';
  return { oldRevision, newRevision, ...comparison, source: { status, fidelity: 'decoded-text' } };
}
