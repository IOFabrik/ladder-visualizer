import { useMemo, CSSProperties } from 'react';
import type { NormalizedRoutine } from '../types/normalized';
import { structuredTextDefaults, uiDefaults } from '../styles/cssDefaults';
import { highlightStructuredText, StructuredTextTokens } from './structured-text';

// ============================================================================
// TYPES
// ============================================================================

export interface StructuredTextViewerProps {
  /** The routine containing ST content */
  routine: NormalizedRoutine;
  /** Custom styles for the container */
  style?: CSSProperties;
  /** Custom class name */
  className?: string;
  /** Show line numbers (default: true) */
  showLineNumbers?: boolean;
  /** Font size in pixels (default: 14) */
  fontSize?: number;
}

/**
 * Structured Text (ST) code viewer with syntax highlighting.
 * 
 * Supports theming via CSS custom properties:
 * - `--st-bg`: Background color
 * - `--st-text`: Default text color
 * - `--st-line-number-color`: Line number color
 * - `--st-line-number-border`: Line number border color
 * - `--st-empty-state-color`: Empty state message color
 * - `--st-keyword-color`: Keyword color (IF, THEN, ELSE, etc.)
 * - `--st-type-color`: Type color (BOOL, INT, REAL, etc.)
 * - `--st-function-color`: Function color (TON, MOV, ADD, etc.)
 * - `--st-string-color`: String literal color
 * - `--st-number-color`: Number literal color
 * - `--st-comment-color`: Comment color
 * - `--st-operator-color`: Operator color
 * - `--st-identifier-color`: Identifier/variable color
 * - `--lv-font-mono`: Monospace font family
 */

// ============================================================================
// STYLES
// ============================================================================

const styles: Record<string, CSSProperties> = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    width: '100%',
    overflow: 'hidden',
    backgroundColor: `var(--st-bg, ${structuredTextDefaults.bg})`,
    fontFamily: `var(--lv-font-mono, ${uiDefaults.fontMono})`,
  },
  scrollContainer: {
    flex: 1,
    overflowY: 'auto',
    overflowX: 'auto',
    padding: '16px',
  },
  codeContainer: {
    display: 'table',
    width: '100%',
    borderCollapse: 'collapse',
  },
  line: {
    display: 'table-row',
  },
  lineNumber: {
    display: 'table-cell',
    textAlign: 'right',
    paddingRight: '16px',
    paddingLeft: '8px',
    userSelect: 'none',
    color: `var(--st-line-number-color, ${structuredTextDefaults.lineNumberColor})`,
    borderRight: `1px solid var(--st-line-number-border, ${structuredTextDefaults.lineNumberBorder})`,
    width: '1%',
    whiteSpace: 'nowrap',
  },
  lineContent: {
    display: 'table-cell',
    paddingLeft: '16px',
    whiteSpace: 'pre',
    color: `var(--st-text, ${structuredTextDefaults.text})`,
  },
  emptyState: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    color: `var(--st-empty-state-color, ${structuredTextDefaults.emptyStateColor})`,
    fontSize: '14px',
  },
};

// ============================================================================
// COMPONENT
// ============================================================================

export function StructuredTextViewer({
  routine,
  style,
  className,
  showLineNumbers = true,
  fontSize = 14,
}: StructuredTextViewerProps) {
  // Get ST content or empty array
  const stLines = useMemo(() => {
    return routine.stContent || [];
  }, [routine.stContent]);

  // Build the full text with the original line numbers in captured source order.
  const highlightedLines = useMemo(() => highlightStructuredText(stLines), [stLines]);

  if (routine.type !== 'ST') {
    return (
      <div style={{ ...styles.container, ...style }} className={className}>
        <div style={styles.emptyState}>
          This viewer only supports Structured Text (ST) routines.
          <br />
          Current routine type: {routine.type}
        </div>
      </div>
    );
  }

  if (stLines.length === 0) {
    return (
      <div style={{ ...styles.container, ...style }} className={className}>
        <div style={styles.emptyState}>
          No Structured Text content in this routine.
        </div>
      </div>
    );
  }

  return (
    <div style={{ ...styles.container, ...style }} className={className}>
      <div style={styles.scrollContainer}>
        <div style={{ ...styles.codeContainer, fontSize }}>
          {highlightedLines.map((line, index) => (
            <div key={index} style={styles.line}>
              {showLineNumbers && (
                <span style={{ ...styles.lineNumber, fontSize }}>
                  {line.source.number}
                </span>
              )}
              <span style={{ ...styles.lineContent, fontSize }}>
                <StructuredTextTokens spans={line.spans} />
                {line.spans.length === 0 && '\u00A0'}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default StructuredTextViewer;
