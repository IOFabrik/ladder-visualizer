import type { CSSProperties } from 'react';
import type { STLine } from '../types';
import { structuredTextDefaults } from '../styles/cssDefaults';

// ============================================================================
// ST SYNTAX HIGHLIGHTING PATTERNS
// ============================================================================

// IEC 61131-3 Structured Text keywords
const ST_KEYWORDS = new Set([
  // Control flow
  'IF', 'THEN', 'ELSE', 'ELSIF', 'END_IF',
  'CASE', 'OF', 'END_CASE',
  'FOR', 'TO', 'BY', 'DO', 'END_FOR',
  'WHILE', 'END_WHILE',
  'REPEAT', 'UNTIL', 'END_REPEAT',
  'EXIT', 'RETURN',
  // Variable declarations
  'VAR', 'VAR_INPUT', 'VAR_OUTPUT', 'VAR_IN_OUT', 'VAR_TEMP', 'VAR_GLOBAL', 'END_VAR',
  'CONSTANT', 'RETAIN', 'AT',
  // Program structure
  'PROGRAM', 'END_PROGRAM',
  'FUNCTION', 'END_FUNCTION',
  'FUNCTION_BLOCK', 'END_FUNCTION_BLOCK',
  // Types
  'TYPE', 'END_TYPE', 'STRUCT', 'END_STRUCT', 'ARRAY', 'OF', 'STRING',
  // Boolean operators
  'AND', 'OR', 'XOR', 'NOT', 'MOD',
  // Other
  'TRUE', 'FALSE', 'NULL',
]);

// IEC 61131-3 data types
const ST_TYPES = new Set([
  'BOOL', 'BYTE', 'WORD', 'DWORD', 'LWORD',
  'SINT', 'INT', 'DINT', 'LINT',
  'USINT', 'UINT', 'UDINT', 'ULINT',
  'REAL', 'LREAL',
  'TIME', 'DATE', 'TIME_OF_DAY', 'TOD', 'DATE_AND_TIME', 'DT',
  'STRING', 'WSTRING', 'CHAR', 'WCHAR',
]);

// Common PLC function names (Rockwell/Allen-Bradley)
const ST_FUNCTIONS = new Set([
  // Math
  'ABS', 'SQRT', 'LN', 'LOG', 'EXP', 'SIN', 'COS', 'TAN', 'ASIN', 'ACOS', 'ATAN',
  'ADD', 'SUB', 'MUL', 'DIV', 'NEG',
  // Comparison
  'EQU', 'NEQ', 'GRT', 'GEQ', 'LES', 'LEQ', 'CMP',
  // Bit operations
  'AND', 'OR', 'XOR', 'NOT', 'BTD', 'BTDT',
  // Timers/Counters
  'TON', 'TOF', 'RTO', 'CTU', 'CTD', 'CTUD', 'RES',
  // Move/Copy
  'MOV', 'MVM', 'MVMT', 'BTD', 'CLR', 'SWPB', 'COP', 'CPS', 'FLL',
  // Array
  'FAL', 'FSC', 'COP', 'FLL', 'AVE', 'SRT', 'STD', 'SIZE',
  // File/Shift
  'BSL', 'BSR', 'FFL', 'FFU', 'LFL', 'LFU',
  // Sequencer
  'SQI', 'SQO', 'SQL',
  // PID
  'PID', 'PIDE',
  // Program control
  'JSR', 'RET', 'SBR', 'JMP', 'LBL', 'MCR', 'AFI', 'NOP', 'EOT', 'TND',
  // I/O
  'MSG', 'GSV', 'SSV', 'IOT',
  // Type conversion
  'TRUNC', 'FRD', 'TOD', 'DEG', 'RAD',
]);

// ============================================================================
// SYNTAX HIGHLIGHTER
// ============================================================================

interface TokenSpan {
  text: string;
  className: string;
}

interface HighlightedLine {
  spans: TokenSpan[];
  blockEnd?: '*)' | '*/';
}

/**
 * Tokenize and highlight a line of Structured Text while carrying multiline
 * block-comment state from the preceding source line.
 */
function highlightLine(line: string, initialBlockEnd?: '*)' | '*/'): HighlightedLine {
  const spans: TokenSpan[] = [];
  let blockEnd = initialBlockEnd;
  let i = 0;

  while (i < line.length) {
    if (blockEnd) {
      const endIdx = line.indexOf(blockEnd, i);
      if (endIdx === -1) {
        spans.push({ text: line.slice(i), className: 'st-comment' });
        i = line.length;
      } else {
        spans.push({ text: line.slice(i, endIdx + 2), className: 'st-comment' });
        i = endIdx + 2;
        blockEnd = undefined;
      }
      continue;
    }

    // Skip whitespace
    if (/\s/.test(line[i])) {
      let ws = '';
      while (i < line.length && /\s/.test(line[i])) {
        ws += line[i];
        i++;
      }
      spans.push({ text: ws, className: '' });
      continue;
    }

    // Single-line comment
    if (line.slice(i, i + 2) === '//') {
      spans.push({ text: line.slice(i), className: 'st-comment' });
      break;
    }

    // Block comment start
    if (line.slice(i, i + 2) === '(*' || line.slice(i, i + 2) === '/*') {
      blockEnd = line.slice(i, i + 2) === '(*' ? '*)' : '*/';
      continue;
    }

    // String literal
    if (line[i] === "'" || line[i] === '"') {
      const quote = line[i];
      let str = quote;
      i++;
      while (i < line.length && line[i] !== quote) {
        // Logix uses dollar escapes for embedded quotes and literal dollars.
        if (line[i] === '$' && i + 1 < line.length) {
          str += line[i] + line[i + 1];
          i += 2;
        } else {
          str += line[i];
          i++;
        }
      }
      if (i < line.length) {
        str += line[i];
        i++;
      }
      spans.push({ text: str, className: 'st-string' });
      continue;
    }

    // Number (including hex, binary, time literals)
    if (/[0-9]/.test(line[i]) || (line[i] === '#' && i + 1 < line.length)) {
      let num = '';
      // Handle time literals like T#5s, PT#100ms
      if (line[i] === '#' || (i > 0 && /[A-Z]/.test(line[i - 1]))) {
        // Already captured the prefix
      }
      // Check for hex (16#), binary (2#), etc.
      while (i < line.length && /[0-9A-Fa-f#_.]/.test(line[i])) {
        num += line[i];
        i++;
      }
      // Include time suffixes
      while (i < line.length && /[smhd]/.test(line[i].toLowerCase())) {
        num += line[i];
        i++;
      }
      spans.push({ text: num, className: 'st-number' });
      continue;
    }

    // Identifier or keyword
    if (/[A-Za-z_]/.test(line[i])) {
      let ident = '';
      while (i < line.length && /[A-Za-z0-9_]/.test(line[i])) {
        ident += line[i];
        i++;
      }
      const upper = ident.toUpperCase();
      if (ST_KEYWORDS.has(upper)) {
        spans.push({ text: ident, className: 'st-keyword' });
      } else if (ST_TYPES.has(upper)) {
        spans.push({ text: ident, className: 'st-type' });
      } else if (ST_FUNCTIONS.has(upper)) {
        spans.push({ text: ident, className: 'st-function' });
      } else {
        spans.push({ text: ident, className: 'st-identifier' });
      }
      continue;
    }

    // Operators and punctuation
    const operators = [':=', '<=', '>=', '<>', '**', '..', '=>'];
    let matched = false;
    for (const op of operators) {
      if (line.slice(i, i + op.length) === op) {
        spans.push({ text: op, className: 'st-operator' });
        i += op.length;
        matched = true;
        break;
      }
    }
    if (matched) continue;

    // Single character operators/punctuation
    if (/[+\-*/=<>()[\]{};:,.]/.test(line[i])) {
      spans.push({ text: line[i], className: 'st-operator' });
      i++;
      continue;
    }

    // Fallback: single character
    spans.push({ text: line[i], className: '' });
    i++;
  }

  return { spans, blockEnd };
}

// Syntax highlighting CSS classes using CSS variables
const syntaxStyles: Record<string, CSSProperties> = {
  'st-keyword': { color: `var(--st-keyword-color, ${structuredTextDefaults.keywordColor})`, fontWeight: 'bold' },
  'st-type': { color: `var(--st-type-color, ${structuredTextDefaults.typeColor})` },
  'st-function': { color: `var(--st-function-color, ${structuredTextDefaults.functionColor})` },
  'st-string': { color: `var(--st-string-color, ${structuredTextDefaults.stringColor})` },
  'st-number': { color: `var(--st-number-color, ${structuredTextDefaults.numberColor})` },
  'st-comment': { color: `var(--st-comment-color, ${structuredTextDefaults.commentColor})`, fontStyle: 'italic' },
  'st-operator': { color: `var(--st-operator-color, ${structuredTextDefaults.operatorColor})` },
  'st-identifier': { color: `var(--st-identifier-color, ${structuredTextDefaults.identifierColor})` },
};

/** Preserve captured order and finish each revision's lexical state before comparison. */
export function highlightStructuredText(lines: readonly STLine[]) {
  let blockEnd: HighlightedLine['blockEnd'];
  return lines.map(source => {
    const highlighted = highlightLine(source.text, blockEnd);
    blockEnd = highlighted.blockEnd;
    return { source, spans: highlighted.spans };
  });
}

export function StructuredTextTokens({ spans }: { spans: readonly TokenSpan[] }) {
  return <>{spans.map((span, index) => <span key={index} className={span.className || undefined}
    style={span.className ? syntaxStyles[span.className] : undefined}>{span.text}</span>)}</>;
}
