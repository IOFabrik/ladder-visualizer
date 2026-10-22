import { useState, type CSSProperties, type ReactNode } from 'react';
import type { PropertyChange } from '../../diff/types';
import { ladderDefaults } from '../../styles/cssDefaults';
import { tableStyles } from '../table/tableStyles';

/** Missing values have different meanings from false, zero, null, and empty text. */
export type ComparisonMissingState = 'not-present' | 'not-exported' | 'unavailable';
export type ComparisonSide = 'old' | 'new';

export interface ComparisonPropertyRow extends PropertyChange {
  label?: string;
  /** The caller supplies unchanged context. This component does not compare values. */
  unchanged?: boolean;
  oldState?: ComparisonMissingState;
  newState?: ComparisonMissingState;
}

export interface ComparisonPropertyGridProps {
  rows: readonly ComparisonPropertyRow[];
  label?: string;
  className?: string;
  renderValue?: (value: unknown, row: ComparisonPropertyRow, side: ComparisonSide) => ReactNode;
}

const missingLabels: Record<ComparisonMissingState, string> = {
  'not-present': 'Not present',
  'not-exported': 'Not exported',
  unavailable: 'Unavailable',
};

/**
 * Render normalized metadata without truthiness fallbacks or JSON dumps.
 * Undefined means Not exported for an applicable normalized field. Callers must
 * supply an explicit state when an entity is absent or data is unavailable.
 */
export function ComparisonValue({ value, state }: { value: unknown; state?: ComparisonMissingState }): ReactNode {
  const [visibleItems, setVisibleItems] = useState(50);
  if (state || value === undefined) return <span>{missingLabels[state ?? 'not-exported']}</span>;
  if (value === '') return <span title="Empty string">""</span>;
  if (value === null) return 'null';
  if (typeof value === 'boolean' || typeof value === 'number' || typeof value === 'bigint') return String(value);
  if (typeof value === 'string') return value;
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) {
    return value.length ? <><ol style={styles.list}>{value.slice(0, visibleItems).map((item, index) =>
      <li key={index}><ComparisonValue value={item} /></li>)}</ol>
      {value.length > 50 && <div style={styles.reveal}>
        <span>Showing {Math.min(visibleItems, value.length)} of {value.length}</span>
        {visibleItems < value.length && <button type="button" style={styles.revealButton}
          onClick={() => setVisibleItems(count => count + 50)}>Show next 50</button>}
      </div>}
    </> : 'No entries';
  }
  if (typeof value === 'object') {
    const fields = Object.entries(value);
    return fields.length ? <dl style={styles.fields}>{fields.map(([name, field]) =>
      <div key={name}><dt style={styles.fieldName}>{name}</dt><dd style={styles.fieldValue}>
        <ComparisonValue value={field} />
      </dd></div>)}</dl> : 'No fields';
  }
  return String(value);
}

/** A read-only grid of engine changes and caller-selected unchanged context. */
export function ComparisonPropertyGrid({ rows, label = 'Property comparison', className, renderValue }: ComparisonPropertyGridProps) {
  const cell = (row: ComparisonPropertyRow, side: ComparisonSide) => {
    const value = side === 'old' ? row.oldValue : row.newValue;
    const state = side === 'old' ? row.oldState : row.newState;
    return state || value === undefined || !renderValue
      ? <ComparisonValue value={value} state={state} /> : renderValue(value, row, side);
  };

  return <div className={className} style={styles.container}>
    <table aria-label={label} style={{ ...tableStyles.table, tableLayout: 'fixed' }}>
      <thead><tr>
        <th scope="col" style={styles.header}>Field</th>
        <th scope="col" style={styles.header}>Previous version</th>
        <th scope="col" style={styles.header}>Current version</th>
      </tr></thead>
      <tbody>{rows.map((row, index) => <tr key={`${row.property}:${index}`} data-change={row.unchanged ? 'unchanged' : 'modified'}>
        <th scope="row" style={{ ...styles.cell, fontWeight: 600 }}>{row.label ?? row.property}</th>
        <td style={{ ...styles.cell, ...(!row.unchanged && styles.previousChange) }}>{cell(row, 'old')}</td>
        <td style={{ ...styles.cell, ...(!row.unchanged && styles.currentChange) }}>{cell(row, 'new')}</td>
      </tr>)}</tbody>
    </table>
  </div>;
}

const styles: Record<string, CSSProperties> = {
  container: { minWidth: 0, overflowX: 'auto' },
  header: { ...tableStyles.header, cursor: 'default', whiteSpace: 'normal' },
  cell: { ...tableStyles.cell, verticalAlign: 'top', textAlign: 'left', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' },
  previousChange: { backgroundColor: `var(--ladder-diff-removed-fill-color, ${ladderDefaults.diffRemovedFillColor})` },
  currentChange: { backgroundColor: `var(--ladder-diff-added-fill-color, ${ladderDefaults.diffAddedFillColor})` },
  list: { margin: 0, paddingInlineStart: '1.5em' },
  reveal: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', marginTop: '4px' },
  revealButton: { font: 'inherit', color: 'inherit', background: 'transparent', border: tableStyles.cell.borderBottom,
    padding: '4px 8px', cursor: 'pointer' },
  fields: { margin: 0 },
  fieldName: { fontWeight: 600 },
  fieldValue: { margin: '0 0 4px 12px' },
};
