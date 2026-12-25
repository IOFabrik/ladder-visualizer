import type { L5XLine, L5XRoutine, L5XRoutines, L5XRung, L5XRungType } from './l5x-types';
import { ensureArray, extractText, parseInt } from './l5x-types';
import type { NormalizedRoutine, NormalizedRoutineType, NormalizedRung, STLine } from '../../types/normalized';
import { parseRungSyntax } from '../rung-parser';
import type { FBDNormalizationContext } from './fbd';
import { normalizeFBDContent } from './fbd';

export function normalizeRoutines(
  routines: L5XRoutines | undefined,
  fbdContext: FBDNormalizationContext
): NormalizedRoutine[] {
  return ensureArray(routines?.Routine).map((routine) => normalizeRoutine(routine, fbdContext));
}

export function normalizeRoutine(
  routine: L5XRoutine,
  fbdContext?: FBDNormalizationContext
): NormalizedRoutine {
  const type = routine['@_Type'] as NormalizedRoutineType;

  return {
    name: routine['@_Name'],
    type,
    rungs:
      type === 'RLL'
        ? normalizeRungs(ensureArray(routine.RLLContent).flatMap((body) => ensureArray(body.Rung)))
        : [],
    stContent:
      type === 'ST'
        ? normalizeSTContent(
            ensureArray(routine.STContent).flatMap((body) => ensureArray(body.Line))
          )
        : undefined,
    fbd:
      type === 'FBD' && routine.FBDContent !== undefined && fbdContext
        ? normalizeFBDContent(ensureArray(routine.FBDContent)[0], fbdContext)
        : undefined,
    description: extractText(routine.Description),
  };
}

/**
 * Normalize Structured Text content
 */
function normalizeSTContent(lines: L5XLine | L5XLine[] | undefined): STLine[] {
  const lineArray = ensureArray(lines);
  return lineArray.map((line) => ({
    number: parseInt(line['@_Number'], 0),
    text: line['#cdata'] ?? line['#text'] ?? '',
  }));
}

function normalizeRungs(rungs: L5XRung | L5XRung[] | undefined): NormalizedRung[] {
  const rungArray = ensureArray(rungs);
  return rungArray.map(normalizeRung);
}

function normalizeRung(rung: L5XRung): NormalizedRung {
  // Extract the raw rung text from the Text element
  // L5X stores rung text in CDATA sections
  const rawText = extractRungText(rung.Text);
  const comment = extractText(rung.Comment);
  const rungNumber = parseInt(rung['@_Number'], 0);
  const rungType = mapRungType(rung['@_Type']);

  // Parse the rung text using the existing parser
  // The rung text format is identical between JSON and L5X exports
  let elements: NormalizedRung['elements'] = [];
  let instructions: NormalizedRung['instructions'] = [];
  let diagnostics: NonNullable<NormalizedRung['diagnostics']> = [];

  if (rawText && rawText.trim()) {
    try {
      const parsed = parseRungSyntax(rawText);
      elements = parsed.elements;
      instructions = parsed.instructions;
      diagnostics = parsed.diagnostics;
    } catch {
      // If parsing fails, keep empty arrays
      // This can happen with malformed rung text
    }
  }

  return {
    number: rungNumber,
    comment,
    raw: rawText,
    elements,
    instructions,
    diagnostics,
    type: rungType,
  };
}

/**
 * Extract rung text from L5X Text element
 * Handles CDATA and various text formats
 */
function extractRungText(
  text: { '#text'?: string; '#cdata'?: string } | string | undefined
): string {
  if (text === undefined) return '';
  if (typeof text === 'string') return text;
  // Check for CDATA content first (most L5X files use CDATA for rung text)
  if (text['#cdata']) return text['#cdata'];
  // Then check for regular text
  if (text['#text']) return text['#text'];
  return '';
}

/**
 * Map L5X rung types to normalized types
 */
function mapRungType(type: L5XRungType): NormalizedRung['type'] {
  const typeMap: Record<L5XRungType, NormalizedRung['type']> = {
    N: 'Normal',
    E: 'Empty',
    D: 'Delete',
    I: 'Insert',
    ID: 'InsertDirect',
    R: 'Replace',
    RD: 'ReplaceDirect',
  };
  return typeMap[type] || 'Normal';
}
