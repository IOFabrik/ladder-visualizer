import type { L5XLine, L5XRoutine, L5XRoutines, L5XRung, L5XRungType } from './l5x-types';
import { ensureArray, extractText, parseInt } from './l5x-types';
import type { NormalizedRoutine, NormalizedRoutineBody, NormalizedRoutineType, NormalizedRung, STLine } from '../../types/normalized';
import { shownBody } from '../../routine-bodies';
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
  const bodies = normalizeBodies(routine, type, fbdContext);
  const shown = shownBody(bodies);

  return {
    name: routine['@_Name'],
    type,
    rungs: shown?.rungs ?? [],
    stContent: shown?.stContent ?? (type === 'ST' ? [] : undefined),
    fbd: shown?.fbd,
    ...(bodies.length > 1 || shown?.onlineEditType !== undefined ? { editBodies: bodies } : {}),
    description: extractText(routine.Description),
  };
}

/** An export writes each online edit of a routine to a body of its own. */
function normalizeBodies(
  routine: L5XRoutine, type: NormalizedRoutineType, fbdContext: FBDNormalizationContext | undefined
): NormalizedRoutineBody[] {
  const bodies = <T extends { '@_OnlineEditType'?: string }>(contents: T | T[] | undefined, normalize: (content: T) => Partial<NormalizedRoutineBody>) =>
    ensureArray(contents).map((content) => ({
      ...(content['@_OnlineEditType'] === undefined ? {} : { onlineEditType: content['@_OnlineEditType'] }),
      rungs: [],
      ...normalize(content),
    }));
  switch (type) {
    case 'RLL': return bodies(routine.RLLContent, (content) => ({ rungs: ensureArray(content.Rung).map(normalizeRung) }));
    case 'ST': return bodies(routine.STContent, (content) => ({ stContent: normalizeSTContent(content.Line) }));
    case 'FBD': return fbdContext ? bodies(routine.FBDContent, (content) => ({ fbd: normalizeFBDContent(content, fbdContext) })) : [];
    default: return [];
  }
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

function normalizeRung(rung: L5XRung): NormalizedRung {
  // Extract the raw rung text from the Text element
  // L5X stores rung text in CDATA sections
  const rawText = extractRungText(rung.Text);
  const comment = extractText(rung.Comment);
  const rungNumber = parseInt(rung['@_Number'], 0);
  const rungType = mapRungType(rung['@_Type']);

  return {
    number: rungNumber,
    comment,
    raw: rawText,
    ...parseRungSyntax(rawText),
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
