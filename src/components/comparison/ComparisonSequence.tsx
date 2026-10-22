import type { CSSProperties, ReactNode } from 'react';
import { tableStyles } from '../table/tableStyles';
import { ComparisonValue, type ComparisonMissingState, type ComparisonSide } from './ComparisonPropertyGrid';

export interface ComparisonSequenceProps<T> {
  label: string;
  oldItems?: readonly T[];
  newItems?: readonly T[];
  oldState?: ComparisonMissingState;
  newState?: ComparisonMissingState;
  renderItem: (item: T, index: number, side: ComparisonSide) => ReactNode;
  className?: string;
}

/** Display both source sequences as ordered lists. No matching or sorting occurs. */
export function ComparisonSequence<T>({ label, oldItems, newItems, oldState, newState, renderItem, className }: ComparisonSequenceProps<T>) {
  const sequence = (items: readonly T[] | undefined, state: ComparisonMissingState | undefined, side: ComparisonSide) => {
    if (state || items === undefined) return <ComparisonValue value={undefined} state={state} />;
    if (!items.length) return <span>No entries</span>;
    return <ol style={styles.list}>{items.map((item, index) => <li key={index}>{renderItem(item, index, side)}</li>)}</ol>;
  };
  return <div className={className} style={styles.container}>
    <table aria-label={label} style={tableStyles.table}>
      <thead><tr>
        <th scope="col" style={styles.header}>Previous version</th>
        <th scope="col" style={styles.header}>Current version</th>
      </tr></thead>
      <tbody><tr>
        <td style={styles.cell}>{sequence(oldItems, oldState, 'old')}</td>
        <td style={styles.cell}>{sequence(newItems, newState, 'new')}</td>
      </tr></tbody>
    </table>
  </div>;
}

const styles: Record<string, CSSProperties> = {
  container: { minWidth: 0, overflowX: 'auto' },
  header: { ...tableStyles.header, cursor: 'default', width: '50%', whiteSpace: 'normal' },
  cell: { ...tableStyles.cell, verticalAlign: 'top', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' },
  list: { margin: 0, paddingInlineStart: '1.5em' },
};
