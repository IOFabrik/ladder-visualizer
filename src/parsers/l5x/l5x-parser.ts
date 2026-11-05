/**
 * L5X Parser - Rockwell Logix5000 XML format parser
 * 
 * Parses L5X files exported from Studio 5000/Logix Designer software.
 */

import type { NormalizedController, PlcDocument } from '../../types/normalized';
import { BaseParser, createFailureResult, createSuccessResult, type ParseResult } from '../parser-interface';
import { createParseError, ParseErrorCodes } from '../parse-error';
import { withParseDeadline, type ParseOptions } from '../resource-guards';
import { readXml } from './read-xml';
import { buildDocument, validateDocumentXml } from './build-document';

/**
 * Parser for Rockwell L5X (Logix5000 XML) export format.
 * This is the native export format from Studio 5000/Logix Designer.
 */
export class L5XParser extends BaseParser {
  readonly id = 'rockwell-l5x';
  readonly name = 'Rockwell L5X Export';
  readonly supportedExtensions = ['.l5x', '.L5X'];
  readonly supportedMimeTypes = ['application/xml', 'text/xml', 'application/l5x'];

  /**
   * Check if input looks like an L5X file
   */
  canParse(input: string | ArrayBuffer): boolean {
    const content = this.inputToString(input);
    
    // Quick checks for L5X signature
    // Must be XML and contain RSLogix5000Content element
    const trimmed = content.trim();
    
    // Must start with XML declaration or root element
    if (!trimmed.startsWith('<?xml') && !trimmed.startsWith('<RSLogix5000Content')) {
      return false;
    }
    
    // Must contain the L5X root element
    return content.includes('<RSLogix5000Content') && content.includes('</RSLogix5000Content>');
  }

  /**
   * Parse L5X input into normalized controller model
   */
  parse(input: string | ArrayBuffer, options?: ParseOptions): ParseResult<NormalizedController> {
    const result = this.parseDocument(input, options);
    if (!result.success || !result.data) return createFailureResult(result.errors ?? [], result);
    const controller = result.data.resources.find(resource => resource.kind === 'controller');
    if (!controller || controller.kind !== 'controller') return createFailureResult([createParseError('Missing controller resource', { code: ParseErrorCodes.INTERNAL_ERROR })]);
    return createSuccessResult(controller.data, {
      warnings: result.warnings,
      parseTimeMs: result.parseTimeMs,
      context: result.context,
      status: result.status === 'partial' ? 'partial' : 'complete',
    });
  }

  /** Parse all declared targets and retain unnormalized source fragments. */
  parseDocument(input: string | ArrayBuffer, options?: ParseOptions): ParseResult<PlcDocument> {
    return this.withTiming(() => {
      const executionOptions = withParseDeadline(options);
      const decoded = readXml(input, executionOptions);
      if (!decoded.success || !decoded.data) return createFailureResult(decoded.errors ?? []);
      return buildDocument(decoded.data, executionOptions);
    });
  }

  /** Validate L5X structure and supported FBD representation without normalization. */
  validate(input: string | ArrayBuffer, options?: ParseOptions): ParseResult<void> {
    const decoded = readXml(input, withParseDeadline(options));
    if (!decoded.success || !decoded.data) return createFailureResult(decoded.errors ?? []);
    return validateDocumentXml(decoded.data.xml);
  }
}

/** Singleton instance of the L5X parser. */
export const l5xParser = new L5XParser();
