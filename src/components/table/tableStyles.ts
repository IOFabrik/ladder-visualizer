import type React from 'react';

/** Shared table styles. The colors come from styles/variables.css. */
export const tableStyles = {
  /** Wrapper style for the entire table component - takes full parent height */
  wrapper: {
    display: 'flex',
    flexDirection: 'column' as const,
    height: '100%',
    overflow: 'hidden',
    minHeight: 0,
  } satisfies React.CSSProperties,

  /** Table header cell style - Windows .NET style blue gradient header */
  header: {
    padding: '6px 8px',
    textAlign: 'left' as const,
    background: 'var(--table-header-bg)',
    borderBottom: '1px solid var(--table-header-border)',
    borderRight: '1px solid var(--table-header-border-right)',
    fontWeight: 600,
    fontSize: '12px',
    fontFamily: 'var(--lv-font-family)',
    userSelect: 'none' as const,
    color: 'var(--table-header-text)',
    whiteSpace: 'nowrap' as const,
  } satisfies React.CSSProperties,

  /** Sticky header cell style - stays at top when scrolling */
  stickyHeader: {
    position: 'sticky' as const,
    top: 0,
    zIndex: 1,
  } satisfies React.CSSProperties,

  /** Sticky thead wrapper */
  stickyThead: {
    position: 'sticky' as const,
    top: 0,
    zIndex: 1,
  } satisfies React.CSSProperties,

  /** Table body cell style - Windows grid cell */
  cell: {
    padding: '4px 8px',
    borderBottom: '1px solid var(--table-cell-border)',
    borderRight: '1px solid var(--table-cell-border-right)',
    fontSize: '12px',
    fontFamily: 'var(--lv-font-family)',
    color: 'var(--table-cell-text)',
    backgroundColor: 'var(--table-cell-bg)',
  } satisfies React.CSSProperties,

  /** Monospace cell style (for code-like values) - now uses default font */
  monoCell: {
    fontFamily: 'var(--lv-font-mono)',
  } satisfies React.CSSProperties,

  /** Filter input style - Windows textbox */
  filterInput: {
    padding: '4px 8px',
    width: '100%',
    maxWidth: '250px',
    border: '1px solid var(--table-filter-border)',
    borderRadius: '0px',
    fontSize: '12px',
    fontFamily: 'var(--lv-font-family)',
    backgroundColor: 'var(--table-filter-bg)',
    color: 'var(--table-filter-text)',
  } satisfies React.CSSProperties,

  /** Filter container style */
  filterContainer: {
    marginBottom: '8px',
    display: 'flex' as const,
    alignItems: 'center' as const,
    gap: '8px',
    flexShrink: 0,
  } satisfies React.CSSProperties,

  /** Count text style */
  countText: {
    color: 'var(--table-count-text)',
    fontSize: '12px',
    fontFamily: 'var(--lv-font-family)',
  } satisfies React.CSSProperties,

  /** Table container style - Windows DataGridView border with scroll */
  tableContainer: {
    flex: 1,
    overflowY: 'auto' as const,
    overflowX: 'auto' as const,
    border: '1px solid var(--table-container-border)',
    backgroundColor: 'var(--table-cell-bg)',
    minHeight: 0,
  } satisfies React.CSSProperties,

  /** Table element style */
  table: {
    width: '100%',
    borderCollapse: 'collapse' as const,
    fontSize: '12px',
    backgroundColor: 'var(--table-cell-bg)',
  } satisfies React.CSSProperties,
};
