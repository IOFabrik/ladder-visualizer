import type { InstructionContext } from '../types/instruction-registry';
import type { ParseError, ParseWarning } from './parse-error';

/** Studio 5000 exports are the only supported input. */
export type FileFormat = 'l5x';
export type ParseStatus = 'complete' | 'partial' | 'failed';

/**
 * Result of a parse operation
 */
export interface ParseResult<T> {
  /** Whether parsing was successful */
  success: boolean;
  /** Whether the supported source content was fully normalized. */
  status?: ParseStatus;
  /** Parsed data (only present if success is true) */
  data?: T;
  /** Errors that occurred during parsing */
  errors?: ParseError[];
  /** Warnings that occurred during parsing (non-fatal) */
  warnings?: ParseWarning[];
  /** Time taken to parse in milliseconds */
  parseTimeMs?: number;
  /** Controller-scoped instruction metadata for rendering AOI calls */
  context?: InstructionContext;
}

/**
 * Create a successful parse result
 */
export function createSuccessResult<T>(
  data: T,
  options?: {
    warnings?: ParseWarning[];
    context?: InstructionContext;
    status?: Exclude<ParseStatus, 'failed'>;
  }
): ParseResult<T> {
  return {
    success: true,
    status: options?.status ?? 'complete',
    data,
    warnings: options?.warnings,
    ...(options?.context ? { context: options.context } : {}),
  };
}

/**
 * Create a failed parse result
 */
export function createFailureResult<T>(errors: ParseError[]): ParseResult<T> {
  return { success: false, status: 'failed', errors };
}
