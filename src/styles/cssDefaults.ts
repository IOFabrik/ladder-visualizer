/**
 * Default values for CSS custom properties.
 * 
 * These values match the definitions in variables.css and should be used
 * as fallbacks when referencing CSS variables in component styles.
 * 
 * This ensures consistency between the CSS file and inline fallbacks,
 * making it easier to maintain and update colors across the library.
 * 
 * @example
 * ```tsx
 * import { tableDefaults } from '../styles/cssDefaults';
 * 
 * const style = {
 *   backgroundColor: `var(--table-cell-bg, ${tableDefaults.cellBg})`,
 * };
 * ```
 */

// ============================================================================
// LADDER DIAGRAM
// ============================================================================

export const ladderDefaults = {
  diffAddedFillColor: '#e8f5e9',
  diffRemovedFillColor: '#ffebee',
} as const;

// ============================================================================
// TABLE
// ============================================================================

export const tableDefaults = {
  headerBg: 'linear-gradient(180deg, #f7f8fa 0%, #e3e7eb 100%)',
  headerText: '#1e1e1e',
  headerBorder: '#a0a0a0',
  headerBorderRight: '#d0d0d0',
  cellBg: '#ffffff',
  cellText: '#1e1e1e',
  cellBorder: '#e0e0e0',
  cellBorderRight: '#e8e8e8',
  rowAltBg: '#f5f5f5',
  rowHoverBg: '#cce8ff',
  filterBg: '#ffffff',
  filterBorder: '#7a7a7a',
  filterText: '#1e1e1e',
  containerBorder: '#a0a0a0',
  countText: '#444444',
} as const;

// ============================================================================
// STRUCTURED TEXT VIEWER
// ============================================================================

export const structuredTextDefaults = {
  bg: '#ffffff',
  text: '#333333',
  lineNumberColor: '#999999',
  lineNumberBorder: '#e0e0e0',
  emptyStateColor: '#666666',
  keywordColor: '#0000ff',
  typeColor: '#267f99',
  functionColor: '#795e26',
  stringColor: '#a31515',
  numberColor: '#098658',
  commentColor: '#008000',
  operatorColor: '#333333',
  identifierColor: '#001080',
} as const;

// ============================================================================
// GENERAL UI
// ============================================================================

export const uiDefaults = {
  fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  fontMono: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
} as const;
