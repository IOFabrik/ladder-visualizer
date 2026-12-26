import { useCallback, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { defaultRangeExtractor, observeElementOffset, useVirtualizer } from '@tanstack/react-virtual';
import { tableStyles } from './tableStyles';

export interface ContinuousColumn<Row> {
  key: string;
  label: string;
  value?: (row: Row) => string | number | boolean | undefined;
  render?: (row: Row) => ReactNode;
  /** Heading style. Its width sets the column width. */
  style?: CSSProperties;
  cellStyle?: CSSProperties;
}
export interface MetadataSort { key: string; ascending: boolean }
const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
export const compareMetadata = (left: unknown, right: unknown) =>
  typeof left === 'number' && typeof right === 'number' ? left - right
    : collator.compare(String(left ?? ''), String(right ?? ''));

// The upstream scroll-reset debounce can outlive its observer subscription.
const observeElementOffsetUntilCleanup: typeof observeElementOffset = (instance, callback) => {
  let active = true;
  const unsubscribe = observeElementOffset(instance, (offset, isScrolling) => {
    if (active) callback(offset, isScrolling);
  });
  return () => { active = false; unsubscribe?.(); };
};

/** Search only collection metadata. Never discover search fields by inspecting loaded values. */
export function useMetadataRows<Row>({ rows, getKey, searchValues, columns, pinnedKey }: {
  rows: readonly Row[]; getKey: (row: Row) => string;
  searchValues: (row: Row) => readonly unknown[]; columns: readonly ContinuousColumn<Row>[];
  /** This row stays first in every sort. The search can still hide it. */
  pinnedKey?: string;
}) {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<MetadataSort>({ key: 'name', ascending: true });
  // Filtering keeps the order, so a typed letter does not sort the rows again.
  const sorted = useMemo(() => {
    const column = columns.find(candidate => candidate.key === sort.key);
    return [...rows].sort((left, right) => {
      const pinned = pinnedKey === undefined ? 0 : Number(getKey(right) === pinnedKey) - Number(getKey(left) === pinnedKey);
      if (pinned) return pinned;
      const order = compareMetadata(column?.value?.(left), column?.value?.(right));
      return (sort.ascending ? order : -order) || compareMetadata(getKey(left), getKey(right));
    });
  }, [columns, getKey, pinnedKey, rows, sort]);
  const filtered = useMemo(() => {
    const text = query.trim().toLocaleLowerCase();
    return text ? sorted.filter(row => searchValues(row).some(value =>
      value !== undefined && String(value).toLocaleLowerCase().includes(text))) : sorted;
  }, [query, searchValues, sorted]);
  return { filtered, query, setQuery, sort, setSort };
}

/** One scrolling table owns horizontal alignment and a sticky heading. Row groups stay together. */
export function ContinuousTable<Row>({ count, rowAt, getKey, getIndexKey, columns, label, title, toolbar, sort, onSort,
  renderRows, estimateSize = 34, keepMountedIndex, scrollResetKey, className = '' }: {
  count: number; rowAt: (index: number) => Row; getKey: (row: Row) => string; getIndexKey?: (index: number) => string;
  columns: readonly ContinuousColumn<Row>[]; label: string; title?: ReactNode; toolbar?: ReactNode;
  sort?: MetadataSort; onSort?: (sort: MetadataSort) => void;
  renderRows?: (row: Row, index: number) => ReactNode; estimateSize?: number; keepMountedIndex?: number; scrollResetKey?: string; className?: string;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const [focusedKey, setFocusedKey] = useState<string>();
  // The virtualizer measures every row again when this function changes.
  const rowKey = useCallback((index: number) => getKey(rowAt(index)), [getKey, rowAt]);
  const indexKey = getIndexKey ?? rowKey;
  const focusedIndex = useMemo(() => {
    if (focusedKey !== undefined) for (let index = 0; index < count; index += 1) if (indexKey(index) === focusedKey) return index;
    return -1;
  }, [count, focusedKey, indexKey]);
  const virtual = useVirtualizer({ count, getScrollElement: () => viewport.current,
    estimateSize: () => estimateSize, overscan: 6, getItemKey: indexKey,
    observeElementOffset: observeElementOffsetUntilCleanup,
    // Keep measurement-driven table layout outside ResizeObserver delivery.
    useAnimationFrameWithResizeObserver: true,
    initialRect: { width: 800, height: 360 }, rangeExtractor: range => {
      const indices = defaultRangeExtractor(range);
      for (const index of [keepMountedIndex, focusedIndex]) if (index !== undefined && index >= 0 && index < count && !indices.includes(index)) indices.push(index);
      return indices.sort((left, right) => left - right);
    } });
  const items = virtual.getVirtualItems();
  useEffect(() => {
    if (!viewport.current || scrollResetKey === undefined) return;
    viewport.current.scrollTop = 0;
    queueMicrotask(() => viewport.current?.dispatchEvent(new Event('scroll')));
  }, [scrollResetKey]);
  const last = items[items.length - 1];
  return <section aria-label={label} className={`continuous-table-container ${className}`} style={{ ...tableStyles.wrapper, minWidth: 0 }}>
    {title && <h3 style={{ margin: '0 0 8px', flexShrink: 0, fontSize: 12, fontWeight: 600 }}>{title}</h3>}
    {toolbar && <div style={{ ...tableStyles.filterContainer, flexWrap: 'wrap' }}>{toolbar}</div>}
    <div ref={viewport} data-continuous-viewport style={{ ...tableStyles.tableContainer, flex: '1 1 0', minHeight: 0 }}>
      <table aria-label={label} style={{ ...tableStyles.table, tableLayout: 'fixed', minWidth:
        columns.reduce((width, column) => width + (typeof column.style?.width === 'number' ? column.style.width : column.key === 'name' ? 260 : 120), 0) }}>
        <thead style={tableStyles.stickyThead}><tr>{columns.map(column => {
          const active = sort?.key === column.key;
          return <th key={column.key} scope="col" aria-sort={active ? sort.ascending ? 'ascending' : 'descending' : undefined}
            style={{ ...tableStyles.header, ...tableStyles.stickyHeader, width: column.key === 'name' ? 260 : 120, ...column.style }}>
            {onSort && column.value ? <button type="button" onClick={() => onSort({ key: column.key, ascending: active ? !sort.ascending : true })}
              aria-label={`Sort by ${column.label}`} style={{ font: 'inherit', color: 'inherit', background: 'none', border: 0, padding: 0, cursor: 'pointer' }}>
              {column.label}{active ? sort.ascending ? ' ▲' : ' ▼' : ''}
            </button> : column.label}
          </th>;
        })}</tr></thead>
        {items.map((item, position) => {
          const row = rowAt(item.index);
          const gap = Math.max(0, item.start - (items[position - 1]?.end ?? 0));
          return <TableGroup key={getKey(row)} gap={gap} columns={columns.length} index={item.index} measure={virtual.measureElement}
            onFocus={() => setFocusedKey(indexKey(item.index))} onBlur={() => setFocusedKey(undefined)}>
            {renderRows ? renderRows(row, item.index) : <tr>{columns.map(column => <td key={column.key} style={{ ...tableStyles.cell, overflowWrap: 'anywhere', ...column.cellStyle }}>
              {column.render ? column.render(row) : String(column.value?.(row) ?? '-')}
            </td>)}</tr>}
          </TableGroup>;
        })}
        <tbody aria-hidden="true"><tr><td colSpan={columns.length} style={{ height: last ? Math.max(0, virtual.getTotalSize() - last.end) : 0, padding: 0, border: 0 }} /></tr></tbody>
      </table>
      {!count && <p role="status" style={tableStyles.countText}>No matching entries. Change the search or select another collection.</p>}
    </div>
  </section>;
}

function TableGroup({ gap, columns, index, measure, onFocus, onBlur, children }: {
  gap: number; columns: number; index: number; measure: (element: HTMLTableSectionElement | null) => void;
  onFocus: () => void; onBlur: () => void; children: ReactNode;
}) {
  return <>{gap > 0 && <tbody aria-hidden="true"><tr><td colSpan={columns} style={{ height: gap, padding: 0, border: 0 }} /></tr></tbody>}
    <tbody data-index={index} ref={measure} onFocusCapture={onFocus} onBlurCapture={event => {
      if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) onBlur();
    }}>{children}</tbody></>;
}

export function MetadataSearch({ query, onChange, label, count, total }: {
  query: string; onChange: (query: string) => void; label: string; count: number; total: number;
}) {
  return <><input aria-label={label} placeholder={label} type="search" value={query}
    onChange={event => onChange(event.target.value)} style={tableStyles.filterInput} />
    <span role="status" style={tableStyles.countText}>{count} of {total}</span></>;
}

/** One expanded owner survives sorting and virtualization; filtering it out releases its detail. */
export function MetadataTable<Row>({ rows, getKey, searchValues, columns, label, searchLabel = 'Find a name or data type',
  renderDetail, onExpandedChange, onSelect, initialExpandedKey, className }: {
  rows: readonly Row[]; getKey: (row: Row) => string; searchValues: (row: Row) => readonly unknown[];
  columns: readonly ContinuousColumn<Row>[]; label: string; searchLabel?: string;
  renderDetail?: (row: Row) => ReactNode; onExpandedChange?: (row: Row | undefined) => void;
  onSelect?: (row: Row) => void; initialExpandedKey?: string; className?: string;
}) {
  const { filtered, query, setQuery, sort, setSort } = useMetadataRows({ rows, getKey, searchValues, columns });
  const [expanded, setExpanded] = useState<string | undefined>(initialExpandedKey);
  const detailId = useId();
  const expandedRow = expanded === undefined ? undefined : filtered.find(row => getKey(row) === expanded);
  useEffect(() => { if (expanded !== undefined && !expandedRow) setExpanded(undefined); }, [expanded, expandedRow]);
  useEffect(() => onExpandedChange?.(expandedRow), [expandedRow, onExpandedChange]);
  const rowAt = useCallback((index: number) => filtered[index], [filtered]);
  return <ContinuousTable count={filtered.length} rowAt={rowAt} getKey={getKey} columns={columns}
    label={label} title={label} sort={sort} onSort={setSort} className={className}
    keepMountedIndex={expandedRow ? filtered.indexOf(expandedRow) : undefined}
    scrollResetKey={`${query}:${sort.key}:${sort.ascending}`}
    toolbar={<MetadataSearch query={query} onChange={setQuery} label={searchLabel} count={filtered.length} total={rows.length} />}
    renderRows={row => {
      const open = getKey(row) === expanded;
      const controls = `${detailId}-${encodeURIComponent(getKey(row))}`;
      return <><tr onClick={() => onSelect?.(row)}>{columns.map((column, index) => <td key={column.key} style={{ ...tableStyles.cell, overflowWrap: 'anywhere' }}>
        {index === 0 && (renderDetail || onSelect) ? <button type="button" aria-expanded={renderDetail ? open : undefined}
          aria-controls={renderDetail ? controls : undefined}
          aria-label={`${renderDetail ? open ? 'Collapse' : 'Expand' : 'Select'} ${column.value?.(row) ?? label}`}
          onClick={event => { event.stopPropagation(); if (renderDetail) setExpanded(open ? undefined : getKey(row)); else onSelect?.(row); }}
          style={{ font: 'inherit', color: 'inherit', border: 0, background: 'none', cursor: 'pointer', textAlign: 'left', overflowWrap: 'anywhere' }}>
          {renderDetail && <span aria-hidden="true">{open ? '▾ ' : '▸ '}</span>}{column.render ? column.render(row) : String(column.value?.(row) ?? '-')}
        </button> : column.render ? column.render(row) : String(column.value?.(row) ?? '-')}
      </td>)}</tr>{open && renderDetail && <tr><td colSpan={columns.length} style={{ ...tableStyles.cell, padding: 12 }}><div id={controls}>{renderDetail(row)}</div></td></tr>}</>;
    }} />;
}
