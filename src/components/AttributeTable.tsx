import { useCallback, useMemo, type CSSProperties } from 'react';
import { diffAttributes, type AttributeDiffRow } from '../diff/diffAttributes';
import { ladderDefaults } from '../styles/cssDefaults';
import { ComparisonValue } from './comparison/ComparisonPropertyGrid';
import { ContinuousTable, MetadataSearch, useMetadataRows, type ContinuousColumn } from './table/ContinuousTable';

export interface AttributeTableProps {
  attributes?: Readonly<Record<string, string>>;
  previousAttributes?: Readonly<Record<string, string>>;
  /** Explicit comparison mode also supports an entirely added or removed record. */
  compare?: boolean;
  /** Keep Name (or normalized name) first among matching rows, regardless of sorting. */
  pinName?: boolean;
  label?: string;
  className?: string;
}

const cellStyle: CSSProperties = { whiteSpace: 'pre-wrap', verticalAlign: 'top' };
const rowKey = (row: AttributeDiffRow) => row.name;

function valueColumn(side: 'oldValue' | 'newValue', label: string, compare: boolean): ContinuousColumn<AttributeDiffRow> {
  return {
    key: side, label, cellStyle, style: { width: 'auto' }, value: row => row[side],
    render: row => <span style={compare && row.kind !== 'unchanged' ? {
      display: 'block',
      backgroundColor: side === 'oldValue'
        ? `var(--ladder-diff-removed-fill-color, ${ladderDefaults.diffRemovedFillColor})`
        : `var(--ladder-diff-added-fill-color, ${ladderDefaults.diffAddedFillColor})`,
    } : undefined}><ComparisonValue value={row[side]} state={row[side] === undefined ? 'not-present' : undefined} /></span>,
  };
}
const name: ContinuousColumn<AttributeDiffRow> = {
  key: 'name', label: 'Attribute', cellStyle: { ...cellStyle, fontWeight: 600 }, style: { width: '35%' }, value: row => row.name,
};
const plainColumns = [name, valueColumn('newValue', 'Value', false)];
const compareColumns = [
  { ...name, style: { width: '25%' } },
  { key: 'kind', label: 'Change', cellStyle, style: { width: 90 }, value: (row: AttributeDiffRow) => row.kind },
  valueColumn('oldValue', 'Previous version', true), valueColumn('newValue', 'Current version', true),
];
const plainSearch = (row: AttributeDiffRow) => [row.name, row.newValue];
const compareSearch = (row: AttributeDiffRow) => [row.name, row.oldValue, row.newValue, row.kind];

/** A searchable, sortable attribute table with no schema or attribute-name allowlist. */
export function AttributeTable({ attributes, previousAttributes, compare = false, pinName = false, label = 'Attributes', className }: AttributeTableProps) {
  const rows = useMemo(() => diffAttributes(compare ? previousAttributes : undefined, attributes), [attributes, compare, previousAttributes]);
  const columns = compare ? compareColumns : plainColumns;
  const pinnedKey = pinName ? ['Name', 'name'].find(key => rows.some(row => row.name === key)) : undefined;
  const { filtered, query, setQuery, sort, setSort } = useMetadataRows({ rows, getKey: rowKey,
    searchValues: compare ? compareSearch : plainSearch, columns, pinnedKey });
  const rowAt = useCallback((index: number) => filtered[index], [filtered]);
  return <ContinuousTable count={filtered.length} rowAt={rowAt} getKey={rowKey} columns={columns}
    label={label} className={className} sort={sort} onSort={setSort} scrollResetKey={`${query}:${sort.key}:${sort.ascending}`}
    toolbar={<MetadataSearch query={query} onChange={setQuery} label="Filter attributes..." count={filtered.length} total={rows.length} />} />;
}
