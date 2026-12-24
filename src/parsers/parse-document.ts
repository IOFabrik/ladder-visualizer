import type { PlcDocument } from '../types/normalized';
import { createFailureResult, type FileFormat, type ParseResult } from './parser-interface';
import { withParseDeadline, type ParseOptions } from './resource-guards';
import { buildDocument } from './l5x/build-document';
import { readXml } from './l5x/read-xml';

/** Parse all declared targets of a Studio 5000 export and retain the source content that has no typed field. */
export function parseDocumentString(
  content: string,
  _format: FileFormat = 'l5x',
  options?: ParseOptions
): ParseResult<PlcDocument> {
  const started = performance.now();
  const executionOptions = withParseDeadline(options);
  const decoded = readXml(content, executionOptions);
  const result = decoded.success && decoded.data
    ? buildDocument(decoded.data, executionOptions)
    : createFailureResult<PlcDocument>(decoded.errors ?? []);
  result.parseTimeMs = performance.now() - started;
  return result;
}
