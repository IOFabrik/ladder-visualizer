import { createParseError, ParseErrorCodes, type ParseError } from './parse-error';

/**
 * Resource limits applied to parser input. The defaults allow typical controller
 * exports while bounding memory and CPU work in browser and service processes.
 */
export interface ParserResourceLimits {
  /** Maximum UTF-8 source size accepted before decoding. */
  maxSourceBytes: number;
  /** Maximum XML element count accepted by the L5X parser. */
  maxXmlNodes: number;
  /** Maximum XML element nesting depth accepted by the L5X parser. */
  maxXmlDepth: number;
}

/**
 * Production-safe defaults. A file with the maximum number of elements opens
 * in less than 10 seconds and 1 GB, also when it holds only ladder rungs, which
 * need the most memory. L5X files do not reach 64 levels.
 */
export const DEFAULT_PARSER_RESOURCE_LIMITS: Readonly<ParserResourceLimits> = {
  maxSourceBytes: 10 * 1024 * 1024,
  maxXmlNodes: 300_000,
  maxXmlDepth: 64,
};

/** Controls a single parse operation. */
export interface ParseOptions {
  /** Abort before or between parser phases using a standard AbortSignal. */
  signal?: AbortSignal;
  /** Maximum elapsed parser time in milliseconds. */
  timeoutMs?: number;
  /** Controlled overrides for the production-safe resource defaults. */
  resourceLimits?: Partial<ParserResourceLimits>;
  /** @internal Absolute monotonic deadline propagated by async entry points. */
  deadlineMs?: number;
}

export function resolveResourceLimits(options?: ParseOptions): ParserResourceLimits {
  return {
    ...DEFAULT_PARSER_RESOURCE_LIMITS,
    ...options?.resourceLimits,
  };
}

/**
 * Check source size without allocating an encoded copy for a string that is
 * already too long. UTF-8 is never shorter than the original UTF-16 string,
 * so String.length is a safe first rejection test.
 */
export function exceedsSourceByteLimit(input: string, maxBytes: number): boolean {
  return input.length > maxBytes || new TextEncoder().encode(input).byteLength > maxBytes;
}

export function createSourceSizeError(maxBytes: number): ParseError {
  return createParseError(
    `Input is larger than the ${formatByteLimit(maxBytes)} source limit. Export a smaller controller scope, or increase maxSourceBytes only for trusted input.`,
    { code: ParseErrorCodes.SOURCE_BYTE_LIMIT_EXCEEDED }
  );
}

export function checkParseExecution(options?: ParseOptions): ParseError | undefined {
  if (options?.signal?.aborted) {
    return createParseError('Parsing was cancelled.', {
      code: ParseErrorCodes.PARSE_CANCELLED,
    });
  }

  const deadlineMs = options?.deadlineMs ?? timeoutDeadline(options?.timeoutMs);
  if (deadlineMs !== undefined && performance.now() >= deadlineMs) {
    return createParseError('Parsing exceeded the configured timeout.', {
      code: ParseErrorCodes.PARSE_TIMEOUT,
    });
  }

  return undefined;
}

export function withParseDeadline(options?: ParseOptions): ParseOptions | undefined {
  if (!options) {
    return undefined;
  }

  return {
    ...options,
    deadlineMs: options.deadlineMs ?? timeoutDeadline(options.timeoutMs),
  };
}

function timeoutDeadline(timeoutMs: number | undefined): number | undefined {
  return timeoutMs === undefined ? undefined : performance.now() + Math.max(0, timeoutMs);
}

function formatByteLimit(bytes: number): string {
  const mebibyte = 1024 * 1024;
  return bytes > 0 && bytes % mebibyte === 0 ? `${bytes / mebibyte} MiB` : `${bytes} bytes`;
}
