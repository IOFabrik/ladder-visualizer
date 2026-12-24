import { parseDocumentString, type ParseOptions, type ParseResult } from '../src/parsers';
import type { NormalizedController } from '../src/types';

/** Parse an export and keep only its controller, for tests that do not need the document around it. */
export function parseController(content: string, options?: ParseOptions): ParseResult<NormalizedController> {
  const { data, ...result } = parseDocumentString(content, 'l5x', options);
  const controller = data?.resources.find(resource => resource.kind === 'controller');
  return controller?.kind === 'controller' ? { ...result, data: controller.data } : result;
}
