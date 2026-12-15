import { createParseError, ParseErrorCodes, type ParseError } from '../parse-error';
import { createFailureResult, type ParseResult } from '../parser-interface';
import {
  DEFAULT_PARSER_RESOURCE_LIMITS, checkParseExecution, createSourceSizeError, withParseDeadline,
  type ParseOptions, type ParserResourceLimits,
} from '../resource-guards';
import { readXml, type DecodedXml } from '../l5x/read-xml';

/** maxXmlNodes also bounds derived AOI dependency-edge visits in a preview. */
export interface PreviewResourceLimits extends ParserResourceLimits {
  /** Includes the manifest; the pinned corpus needs at most 262 observed files. */
  maxFiles: number;
  /** Maximum bytes for one selected declaration, datatype or property response. */
  maxSelectedBytes?: number;
}
export const DEFAULT_PREVIEW_RESOURCE_LIMITS: Readonly<Required<PreviewResourceLimits>> = {
  ...DEFAULT_PARSER_RESOURCE_LIMITS, maxFiles: 2048, maxSelectedBytes: 8 * 1024 * 1024,
};
export interface PreviewOperationOptions extends ParseOptions {
  resourceLimits?: Partial<PreviewResourceLimits>;
  readConcurrency?: number;
}

export class PreviewOperationError extends Error {
  constructor(readonly issue: ParseError) { super(issue.message); this.name = 'PreviewOperationError'; }
}

/** A file's remaining allowance is not the configured limit for the whole operation. */
export function previewNodeLimitMessage(limit: number, remaining?: number): string {
  return `The preview exceeds the shared limit of ${limit.toLocaleString('en-US')} XML elements and generated lines.`
    + (remaining === undefined ? '' : ` The remaining allowance for this file was ${Math.max(0, remaining).toLocaleString('en-US')}.`)
    + ' Use Raw to inspect the original file.';
}

/** One revision's work budget. Its owner disposes it after capture, verification and assembly. */
export class PreviewOperation {
  readonly limits: Readonly<Required<PreviewResourceLimits>>;
  readonly options: Readonly<ParseOptions>;
  readonly readConcurrency: number;
  private counts = { files: 0, bytes: 0, xmlNodes: 0 };
  private firstFailure?: ParseError;
  private closed = false;
  private cleaned = false;
  private timer?: ReturnType<typeof setTimeout>;
  private readonly stopped: Promise<{ stopped: true }>;
  private release!: (value: { stopped: true }) => void;
  private readonly onAbort = () => this.stop(createParseError('Parsing was cancelled.', { code: ParseErrorCodes.PARSE_CANCELLED }));

  constructor(options?: PreviewOperationOptions) {
    this.stopped = new Promise(resolve => { this.release = resolve; });
    this.limits = Object.freeze({ ...DEFAULT_PREVIEW_RESOURCE_LIMITS, ...options?.resourceLimits });
    this.readConcurrency = options?.readConcurrency ?? 4;
    this.options = Object.freeze(withParseDeadline({ ...options, resourceLimits: this.limits })!);
    if (Object.values(this.limits).some(value => !Number.isSafeInteger(value) || value < 0)
      || !Number.isSafeInteger(this.readConcurrency) || this.readConcurrency < 1
      || (options?.timeoutMs !== undefined && (!Number.isFinite(options.timeoutMs) || options.timeoutMs < 0))
      || (this.options.deadlineMs !== undefined && !Number.isFinite(this.options.deadlineMs))) {
      this.stop(createParseError('Preview limits must be finite nonnegative integers and readConcurrency must be a positive integer.', {
        code: 'INVALID_PREVIEW_LIMIT',
      }));
      return;
    }
    this.options.signal?.addEventListener('abort', this.onAbort, { once: true });
    const error = checkParseExecution(this.options);
    if (error) this.stop(error);
    else this.armDeadline();
  }

  get failure(): ParseError | undefined { return this.firstFailure; }
  get usage(): Readonly<typeof this.counts> { return Object.freeze({ ...this.counts }); }

  private armDeadline(): void {
    const deadline = this.options.deadlineMs;
    if (deadline === undefined || this.firstFailure || this.closed) return;
    this.timer = setTimeout(() => {
      const error = checkParseExecution(this.options);
      if (error) this.stop(error);
      else this.armDeadline();
    }, Math.min(2_147_483_647, Math.max(0, deadline - performance.now())));
  }

  private clean(): void {
    if (this.cleaned) return;
    this.cleaned = true;
    if (this.timer !== undefined) clearTimeout(this.timer);
    this.options.signal?.removeEventListener('abort', this.onAbort);
  }

  stop(issue: ParseError, path?: string): void {
    if (this.firstFailure) return;
    this.firstFailure = Object.freeze({ ...issue,
      ...(path === undefined ? {} : { location: Object.freeze({ ...issue.location, path }) }),
    });
    this.clean();
    // Resolve rather than reject: an unused context must not emit unhandled rejections.
    this.release({ stopped: true });
  }

  check(path?: string): void {
    if (!this.firstFailure) {
      const error = checkParseExecution(this.options);
      if (error) this.stop(error, path);
    }
    if (this.firstFailure) throw new PreviewOperationError(this.firstFailure);
    if (this.closed) throw new PreviewOperationError(createParseError('The preview operation has finished.', { code: 'PREVIEW_OPERATION_CLOSED' }));
  }

  private count(value: number, path: string): void {
    this.check(path);
    if (!Number.isSafeInteger(value) || value < 0) {
      this.stop(createParseError('Preview work counts must be nonnegative safe integers.', { code: 'INVALID_PREVIEW_LIMIT' }), path);
      this.check(path);
    }
  }

  /** Observed files and declared payload+manifest are checked as maxima, not added twice. */
  checkFileCount(count: number, path = ''): void {
    this.count(count, path);
    this.counts.files = Math.max(this.counts.files, count);
    if (count > this.limits.maxFiles) {
      this.stop(createParseError(`The preview exceeds the ${this.limits.maxFiles} file limit.`, { code: 'PREVIEW_FILE_LIMIT_EXCEEDED' }), path);
      this.check(path);
    }
  }

  chargeBytes(count: number, path: string): void {
    this.count(count, path);
    this.counts.bytes += count;
    if (this.counts.bytes > this.limits.maxSourceBytes) {
      this.stop(createSourceSizeError(this.limits.maxSourceBytes), path);
      this.check(path);
    }
  }

  /** Conservative pre-read gate for accepted supplier hints; never charges actual byte usage. */
  checkByteHints(entries: readonly { path: string; sizeBytes: number }[]): void {
    let hinted = this.counts.bytes;
    for (const entry of entries) {
      this.check(entry.path);
      if (typeof entry.sizeBytes === 'number' && entry.sizeBytes >= 0) hinted += entry.sizeBytes;
      if (hinted > this.limits.maxSourceBytes) {
        this.stop(createParseError('The preview reader size hints exceed the configured byte limit before reading.', {
          code: ParseErrorCodes.SOURCE_BYTE_LIMIT_EXCEEDED,
        }), entry.path);
        this.check(entry.path);
      }
    }
  }

  /** Call before allocating ST Lines or additional native CDATA sections. */
  chargeGeneratedLines(count: number, path: string): void {
    this.chargeNodes(count, path);
  }

  chargeNodes(count: number, path: string): void {
    this.count(count, path);
    this.counts.xmlNodes += count;
    if (this.counts.xmlNodes > this.limits.maxXmlNodes) {
      this.stop(createParseError(previewNodeLimitMessage(this.limits.maxXmlNodes), {
        code: ParseErrorCodes.XML_NODE_LIMIT_EXCEEDED,
      }), path);
      this.check(path);
    }
  }

  decodeXml(input: string | ArrayBuffer, path: string): ParseResult<DecodedXml> {
    try {
      this.check(path);
      const result = readXml(input, { ...this.options, resourceLimits: {
        ...this.limits, maxXmlNodes: this.limits.maxXmlNodes - this.counts.xmlNodes,
      } }, nodes => this.chargeNodes(nodes, path));
      if (!result.success || !result.data) {
        const issue = result.errors?.[0] ?? createParseError('Could not decode preview XML.', { code: ParseErrorCodes.INVALID_XML });
        // Malformed content belongs to its physical file. Safety, resource and
        // execution failures still terminate this revision's shared operation.
        if (issue.code === ParseErrorCodes.INVALID_XML) return result;
        this.stop(issue.code === ParseErrorCodes.XML_NODE_LIMIT_EXCEEDED ? {
          ...issue, message: previewNodeLimitMessage(this.limits.maxXmlNodes, this.limits.maxXmlNodes - this.counts.xmlNodes), cause: issue,
        } : issue, path);
        return createFailureResult([this.firstFailure!]);
      }
      return result;
    } catch (error) {
      if (error instanceof PreviewOperationError) return createFailureResult([error.issue]);
      throw error;
    }
  }

  /** Cancellation is live before invoking the supplier, even if it aborts synchronously. */
  async wait<T>(action: () => PromiseLike<T> | T, path: string): Promise<T> {
    this.check(path);
    const outcome = await Promise.race([
      this.stopped,
      Promise.resolve().then(() => { this.check(path); return action(); })
        .then(value => ({ value }), error => ({ error })),
    ]);
    this.check(path);
    if ('error' in outcome) throw outcome.error;
    if ('value' in outcome) return outcome.value;
    throw new PreviewOperationError(createParseError('The preview operation has finished.', { code: 'PREVIEW_OPERATION_CLOSED' }));
  }

  dispose(): void {
    if (this.closed) return;
    this.closed = true;
    this.clean();
    this.release({ stopped: true });
  }
}

export const createPreviewOperation = (options?: PreviewOperationOptions): PreviewOperation => new PreviewOperation(options);
