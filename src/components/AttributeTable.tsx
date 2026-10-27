import type { CSSProperties } from 'react';
import { diffAttributes, type AttributeDiffRow } from '../diff/diffAttributes';
import { ladderDefaults } from '../styles/cssDefaults';
import { ComparisonValue } from './comparison/ComparisonPropertyGrid';
import { GenericTable, type ColumnDefinition } from './table/GenericTable';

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

const cellStyle: CSSProperties = { whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', verticalAlign: 'top' };

/** A searchable, sortable attribute table with no schema or attribute-name allowlist. */
export function AttributeTable({ attributes, previousAttributes, compare = false, pinName = false, label = 'Attributes', className }: AttributeTableProps) {
  const rows = diffAttributes(compare ? previousAttributes : undefined, attributes);
  const pinned = pinName ? rows.find(row => row.name === 'Name') ?? rows.find(row => row.name === 'name') : undefined;
  const valueColumn = (side: 'oldValue' | 'newValue', header: string): ColumnDefinition<AttributeDiffRow> => ({
    key: side, header, cellStyle,
    render: row => <span style={compare && row.kind !== 'unchanged' ? {
      display: 'block',
      backgroundColor: side === 'oldValue'
        ? `var(--ladder-diff-removed-fill-color, ${ladderDefaults.diffRemovedFillColor})`
        : `var(--ladder-diff-added-fill-color, ${ladderDefaults.diffAddedFillColor})`,
    } : undefined}><ComparisonValue value={row[side]} state={row[side] === undefined ? 'not-present' : undefined} /></span>,
  });
  const columns: ColumnDefinition<AttributeDiffRow>[] = [
    { key: 'name', header: 'Attribute', bold: true, cellStyle },
    ...(compare ? [
      { key: 'kind', header: 'Change', cellStyle },
      valueColumn('oldValue', 'Previous version'),
    ] : []),
    valueColumn('newValue', compare ? 'Current version' : 'Value'),
  ];
  return <GenericTable data={rows} columns={columns} getRowKey={row => row.name}
    filterFields={compare ? ['name', 'oldValue', 'newValue', 'kind'] : ['name', 'newValue']}
    defaultSortKey="name" itemLabel="attributes" filterPlaceholder="Filter attributes..."
    ariaLabel={label} className={className} pinnedRowKey={pinned?.name} />;
}
