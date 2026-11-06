import type { NormalizedRoutine, PlcDocument } from '../../types/normalized';
import { checkParseExecution, type ParseOptions } from '../resource-guards';
import type { ParseError } from '../parse-error';

interface SourceElement {
  path: string;
  start: number;
  occurrences: Map<string, number>;
}

/** Resolve a logical routine to its already-validated physical XML input. */
export type SFCRoutineSourceResolver = (sourcePath: string) => { content: string; sourcePath: string };

/**
 * Parse SFC routine source ranges after the document has passed XML validation
 * and resource guards. Slice the original input: XML parser metadata indexes
 * refer to newline-normalized text and cannot preserve original CRLF offsets.
 * Match document resources by occurrence path, including program/AOI ownership.
 * Preview assembly supplies physical paths/content without serializing its tree.
 */
export function parseSFCRoutineSources(
  document: PlcDocument,
  source: string,
  options?: ParseOptions,
  resolveSource?: SFCRoutineSourceResolver
): ParseError | undefined {
  const inputs = new Map<string, Map<string, NormalizedRoutine[]>>();
  for (const resource of document.resources) {
    if (resource.kind === 'routine' && resource.data.type === 'SFC') {
      const executionError = checkParseExecution(options);
      if (executionError) return executionError;
      const physical = resolveSource?.(resource.sourcePath);
      const content = physical?.content ?? source, path = physical?.sourcePath ?? resource.sourcePath;
      const routines = inputs.get(content) ?? new Map<string, NormalizedRoutine[]>();
      const targets = routines.get(path) ?? [];
      targets.push(resource.data);
      routines.set(path, targets);
      inputs.set(content, routines);
    }
  }
  for (const [content, routines] of inputs) {
    const error = parseSource(content, routines, options);
    if (error) return error;
  }
  return undefined;
}

/** Scan each original input once, even when it supplies several owned routines. */
function parseSource(source: string, routines: ReadonlyMap<string, readonly NormalizedRoutine[]>, options?: ParseOptions): ParseError | undefined {
  const stack: SourceElement[] = [{ path: '', start: 0, occurrences: new Map() }];
  const retain = (element: SourceElement, end: number) => {
    for (const routine of routines.get(element.path) ?? []) {
      routine.rawSource = {
        format: 'xml',
        text: source.slice(element.start, end),
        sourcePath: element.path,
        startOffset: element.start,
        endOffset: end,
      };
    }
  };

  let offset = 0;
  while ((offset = source.indexOf('<', offset)) !== -1) {
    const executionError = checkParseExecution(options);
    if (executionError) return executionError;
    // These constructs can contain literal tags, including </Routine>.
    if (source.startsWith('<!--', offset)) {
      offset = source.indexOf('-->', offset + 4) + 3;
      continue;
    }
    if (source.startsWith('<![CDATA[', offset)) {
      offset = source.indexOf(']]>', offset + 9) + 3;
      continue;
    }
    if (source.startsWith('<?', offset)) {
      offset = source.indexOf('?>', offset + 2) + 2;
      continue;
    }

    // An attribute may contain >; only an unquoted > closes the tag.
    let quote: string | undefined;
    let end = offset + 1;
    for (; end < source.length; end++) {
      const char = source[end];
      if (quote) {
        if (char === quote) quote = undefined;
      } else if (char === '"' || char === "'") {
        quote = char;
      } else if (char === '>') {
        break;
      }
    }
    if (source.startsWith('</', offset)) {
      retain(stack.pop()!, end + 1);
    } else {
      const name = source.slice(offset + 1, end).match(/^[^\s/>]+/)![0];
      const parent = stack[stack.length - 1];
      const occurrence = (parent.occurrences.get(name) ?? 0) + 1;
      parent.occurrences.set(name, occurrence);
      const element: SourceElement = {
        path: parent.path === ''
          ? `/${name}`
          : `${parent.path}/${name}[${occurrence}]`,
        start: offset,
        occurrences: new Map(),
      };
      if (/\/\s*$/.test(source.slice(offset + 1, end))) retain(element, end + 1);
      else stack.push(element);
    }
    offset = end + 1;
  }
  return checkParseExecution(options);
}
