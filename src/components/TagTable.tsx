import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import type {
  NormalizedArrayTagValue,
  NormalizedDataType,
  NormalizedDataTypeMember,
  NormalizedDecoratedTagValue,
  NormalizedStructureTagValue,
  NormalizedTag,
} from '../types';
import type { ColumnDefinition } from './table';
import {
  combineStyles,
  getRowStyle as getDefaultRowStyle,
  tableStyles,
} from './table/tableStyles';
import { ContinuousTable, MetadataSearch, useMetadataRows, type ContinuousColumn } from './table/ContinuousTable';
import { DEFAULT_PARSER_RESOURCE_LIMITS } from '../parsers/resource-guards';

export interface TagTableProps {
  /** Array of tags to display */
  tags: NormalizedTag[];
  /** Optional resolved catalog used to describe raw-only structured tags. */
  dataTypes?: readonly NormalizedDataType[];
  /** Optional CSS class name */
  className?: string;
  /** Callback when a tag or one of its descendants is selected */
  onTagSelect?: (tag: NormalizedTag) => void;
  /** Additional columns appended after the Studio 5000-compatible columns */
  extraColumns?: ColumnDefinition<NormalizedTag>[];
  /** Optional row style override */
  getRowStyle?: (tag: NormalizedTag, index: number) => CSSProperties | undefined;
}

interface TagTableRow {
  id: string;
  tag: NormalizedTag;
  name: string;
  depth: number;
  value?: string;
  forceMask?: string;
  style?: string;
  dataType?: string;
  description?: string;
  constant?: boolean;
  topLevel: boolean;
  children: TagRows | (() => TagRows);
  parentId?: string;
  siblingIndex?: number;
}

const COMPOSITE_VALUE = '{...}';
const EMPTY_VALUE = '-';
const EMPTY_DATA_TYPES: readonly NormalizedDataType[] = [];
const payloadFields = new Set(['data', 'value', 'forcedata', 'forcevalue', 'forcemask', 'defaultdata', 'defaultvalue', 'comments', 'members', 'values']);
const headerFields: readonly (keyof NormalizedTag)[] = ['name', 'tagType', 'dataType', 'radix', 'dimensions', 'constant',
  'canForce', 'externalAccess', 'scope', 'programName', 'description', 'aliasFor'];
function extraMetadata(tag: NormalizedTag, column: ColumnDefinition<NormalizedTag>) {
  const field = String(column.sortKey ?? column.key);
  if (payloadFields.has(field.split('.')[0].toLowerCase())) return undefined;
  const value = (tag as unknown as Record<string, unknown>)[field];
  return typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
    || field === 'dimensions' && Array.isArray(value) ? value : undefined;
}
interface RowSequence { length: number; at(index: number): TagTableRow; keyAt(index: number): string }
type TagRows = readonly TagTableRow[] | RowSequence;
const lazyRows = <T,>(items: readonly T[], build: (item: T, index: number) => TagTableRow,
  key: (item: T, index: number) => string): RowSequence =>
  ({ length: items.length, at: index => build(items[index], index), keyAt: index => key(items[index], index) });
function childRows(row: TagTableRow): RowSequence {
  const rows = typeof row.children === 'function' ? row.children() : row.children;
  return { length: rows.length,
    keyAt: index => Array.isArray(rows) ? rows[index].id : (rows as RowSequence).keyAt(index),
    at: index => ({ ...(Array.isArray(rows) ? rows[index] : (rows as RowSequence).at(index)),
    parentId: row.id, siblingIndex: index }) };
}
const owners = new WeakMap<NormalizedTag, number>();
let nextOwner = 0;
function rowId(tag: NormalizedTag, path: string): string {
  if (!owners.has(tag)) owners.set(tag, nextOwner++);
  return `${tag.scope}:${tag.programName ?? ''}:${owners.get(tag)}:${path}`;
}
const tagKey = (tag: NormalizedTag) => rowId(tag, tag.name);

function memberPath(parentPath: string, memberName: string | undefined): string {
  return memberName ? `${parentPath}.${memberName}` : parentPath;
}

function indexPath(parentPath: string, index: number[]): string {
  return `${parentPath}[${index.join(',')}]`;
}

/** Virtual keys use source identity without building rows or reading their payloads. */
function valueKey(value: NormalizedDecoratedTagValue, tag: NormalizedTag, parentPath: string, occurrence: number): string {
  const name = value.kind === 'configuration' ? value.elementName : value.kind === 'alarm' ? value.alarmType : value.name;
  const id = rowId(tag, memberPath(parentPath, name));
  return value.kind === 'configuration' ? `${id}:configuration:${occurrence}` : id;
}

function formatDataType(dataType: string | undefined, dimensions: number[] = []): string | undefined {
  if (!dataType) return undefined;
  return dimensions.length ? `${dataType}[${dimensions.join(',')}]` : dataType;
}

function firstCommentText(tag: NormalizedTag, path: string): string | undefined {
  const operand = path.startsWith(tag.name) ? path.slice(tag.name.length) : path;
  const comment = (tag.comments ?? []).find((candidate) => candidate.operand === operand);
  return comment?.text ?? comment?.values[0] ?? comment?.localizedTexts[0]?.text;
}

function atomicRow(
  value: Extract<NormalizedDecoratedTagValue, { kind: 'atomic' }>,
  tag: NormalizedTag,
  parentPath: string,
  depth: number,
  inheritedStyle?: string
): TagTableRow {
  const path = memberPath(parentPath, value.name);
  return {
    id: rowId(tag, path),
    tag,
    name: path,
    depth,
    value: value.value,
    forceMask: value.forceValue,
    style: value.radix ?? inheritedStyle,
    dataType: value.dataType,
    description: firstCommentText(tag, path),
    topLevel: false,
    children: [],
  };
}

function structureChildren(
  structure: NormalizedStructureTagValue,
  tag: NormalizedTag,
  path: string,
  depth: number
): RowSequence {
  return lazyRows(structure.members, (member, index) => valueRow(member, tag, path, depth, index),
    (member, index) => valueKey(member, tag, path, index));
}

function arrayChildren(
  array: NormalizedArrayTagValue,
  tag: NormalizedTag,
  path: string,
  depth: number
): RowSequence {
  return lazyRows(array.elements, (element) => {
    const elementPath = indexPath(path, element.index);
    const structures = element.structures;
    const members = structures.flatMap(structure => structure.members);
    const children = lazyRows(members, (member, index) => valueRow(member, tag, elementPath, depth + 1, index),
      (member, index) => valueKey(member, tag, elementPath, index));
    return {
      id: rowId(tag, elementPath),
      tag,
      name: elementPath,
      depth,
      value: structures.length ? COMPOSITE_VALUE : element.value,
      forceMask: structures.length ? COMPOSITE_VALUE : element.forceValue,
      style: array.radix,
      dataType: structures[0]?.dataType ?? array.dataType,
      description: firstCommentText(tag, elementPath),
      topLevel: false,
      children,
    };
  }, element => rowId(tag, indexPath(path, element.index)));
}

function valueRow(
  value: NormalizedDecoratedTagValue,
  tag: NormalizedTag,
  parentPath: string,
  depth: number,
  occurrence = 0
): TagTableRow {
  switch (value.kind) {
    case 'atomic':
      return atomicRow(value, tag, parentPath, depth);
    case 'structure': {
      const path = memberPath(parentPath, value.name);
      return {
        id: rowId(tag, path),
        tag,
        name: path,
        depth,
        value: COMPOSITE_VALUE,
        forceMask: COMPOSITE_VALUE,
        dataType: value.dataType,
        description: firstCommentText(tag, path),
        topLevel: false,
        children: () => structureChildren(value, tag, path, depth + 1),
      };
    }
    case 'array': {
      const path = memberPath(parentPath, value.name);
      return {
        id: rowId(tag, path),
        tag,
        name: path,
        depth,
        value: COMPOSITE_VALUE,
        forceMask: COMPOSITE_VALUE,
        style: value.radix,
        dataType: formatDataType(value.dataType, value.dimensions),
        description: firstCommentText(tag, path),
        topLevel: false,
        children: () => arrayChildren(value, tag, path, depth + 1),
      };
    }
    case 'configuration': {
      const path = memberPath(parentPath, value.elementName);
      const id = `${rowId(tag, path)}:configuration:${occurrence}`;
      return {
        id, tag, name: path, depth, value: COMPOSITE_VALUE, topLevel: false,
        children: () => lazyRows(Object.entries(value.attributes), ([name, attribute]) => ({
          id: `${id}.@${name}`, tag, name: `${path}.@${name}`, depth: depth + 1,
          value: attribute === '' ? '""' : attribute, topLevel: false, children: [],
        }), ([name]) => `${id}.@${name}`),
      };
    }
    case 'alarm':
      return {
        id: rowId(tag, `${parentPath}.${value.alarmType}`),
        tag,
        name: `${parentPath}.${value.alarmType}`,
        depth,
        value: COMPOSITE_VALUE,
        dataType: `${value.alarmType} alarm`,
        topLevel: false,
        children: [],
      };
  }
}

function decoratedValues(tag: NormalizedTag): NormalizedDecoratedTagValue[] {
  return (tag.data ?? []).flatMap((representation) => representation.values);
}

function scalarFallback(tag: NormalizedTag): string | undefined {
  const stringValue = (tag.data ?? [])
    .find((representation) => representation.format === 'String')?.text;
  const l5kValue = (tag.data ?? [])
    .find((representation) => representation.format === 'L5K')?.text;
  const value = stringValue ?? l5kValue ?? tag.value;
  return value === undefined ? undefined : String(value);
}

function arrayIndex(dimensions: readonly number[], ordinal: number): number[] {
  const indices = Array<number>(dimensions.length);
  for (let dimension = dimensions.length - 1; dimension >= 0; dimension -= 1) {
    indices[dimension] = ordinal % dimensions[dimension];
    ordinal = Math.floor(ordinal / dimensions[dimension]);
  }
  return indices;
}

function declaredMemberRows(
  members: readonly NormalizedDataTypeMember[],
  tag: NormalizedTag,
  path: string,
  depth: number,
  dataTypeMap: ReadonlyMap<string, NormalizedDataType>,
  ancestors: ReadonlySet<string>
): RowSequence {
  return lazyRows(members.filter(member => !member.hidden), (member) => declaredValueRow(
      member.name,
      member.dataType,
      member.dimensions ?? (member.dimension > 0 ? [member.dimension] : []),
      tag,
      path,
      depth,
      dataTypeMap,
      ancestors,
      member.description,
      member.radix,
      member.storageTarget ? 'BOOL' : undefined
    ), member => rowId(tag, memberPath(path, member.name)));
}

function declaredValueRow(
  name: string | undefined,
  declaredDataType: string,
  dimensions: number[],
  tag: NormalizedTag,
  parentPath: string,
  depth: number,
  dataTypeMap: ReadonlyMap<string, NormalizedDataType>,
  ancestors: ReadonlySet<string>,
  description?: string,
  style?: string,
  displayDataType?: string
): TagTableRow {
  const path = name ? memberPath(parentPath, name) : parentPath;
  const arrayDimensions = dimensions.filter((dimension) => dimension > 0);
  const dataType = dataTypeMap.get(declaredDataType);
  const isStructure = !!dataType?.members.length;
  const canExpandStructure = isStructure && !ancestors.has(declaredDataType);
  const nextAncestors = new Set(ancestors).add(declaredDataType);

  if (arrayDimensions.length) {
    return {
      id: rowId(tag, path), tag, name: path, depth,
      value: COMPOSITE_VALUE,
      forceMask: COMPOSITE_VALUE,
      style,
      dataType: formatDataType(displayDataType ?? declaredDataType, arrayDimensions),
      description: firstCommentText(tag, path) ?? description,
      topLevel: false,
      children: () => ({ length: arrayDimensions.reduce((length, dimension) => length * dimension, 1),
        keyAt: ordinal => rowId(tag, indexPath(path, arrayIndex(arrayDimensions, ordinal))), at: ordinal => {
        const index = arrayIndex(arrayDimensions, ordinal);
        const elementPath = indexPath(path, index);
        return {
          id: rowId(tag, elementPath), tag, name: elementPath, depth: depth + 1,
          value: canExpandStructure ? COMPOSITE_VALUE : undefined,
          forceMask: canExpandStructure ? COMPOSITE_VALUE : undefined,
          style,
          dataType: displayDataType ?? declaredDataType,
          description: firstCommentText(tag, elementPath),
          topLevel: false,
          children: canExpandStructure
            ? () => declaredMemberRows(
                dataType!.members, tag, elementPath, depth + 2, dataTypeMap, nextAncestors
              )
            : [],
        };
      } }),
    };
  }

  return {
    id: rowId(tag, path), tag, name: path, depth,
    value: canExpandStructure ? COMPOSITE_VALUE : undefined,
    forceMask: canExpandStructure ? COMPOSITE_VALUE : undefined,
    style,
    dataType: displayDataType ?? declaredDataType,
    description: firstCommentText(tag, path) ?? description,
    topLevel: false,
    children: canExpandStructure
      ? () => declaredMemberRows(dataType!.members, tag, path, depth + 1, dataTypeMap, nextAncestors)
      : [],
  };
}

function buildTagRow(
  tag: NormalizedTag,
  dataTypeMap: ReadonlyMap<string, NormalizedDataType>
): TagTableRow {
  const values = decoratedValues(tag);
  const primary = values.length === 1 ? values[0] : undefined;
  let children: TagRows | (() => TagRows) = [];
  let value = scalarFallback(tag);
  let forceMask = tag.forceData?.[0]?.value;
  let style = tag.radix;
  let dataType = formatDataType(tag.dataType, tag.dimensions);
  const definition = tag.dataType ? dataTypeMap.get(tag.dataType) : undefined;
  const hasStringValue = value !== undefined && !tag.dimensions?.length
    && (definition?.family === 'StringFamily' || definition?.category === 'String');

  if (primary?.kind === 'atomic') {
    value = primary.value ?? value;
    forceMask = primary.forceValue ?? forceMask;
    style = primary.radix ?? style;
    dataType = primary.dataType ?? dataType;
  } else if (primary?.kind === 'structure') {
    value = COMPOSITE_VALUE;
    forceMask = COMPOSITE_VALUE;
    dataType = primary.dataType ?? dataType;
    children = () => structureChildren(primary, tag, tag.name, 1);
  } else if (primary?.kind === 'array') {
    value = COMPOSITE_VALUE;
    forceMask = COMPOSITE_VALUE;
    style = primary.radix ?? style;
    dataType = formatDataType(primary.dataType ?? tag.dataType, primary.dimensions);
    children = () => arrayChildren(primary, tag, tag.name, 1);
  } else if (values.length) {
    value = COMPOSITE_VALUE;
    children = () => lazyRows(values, (item, index) => valueRow(item, tag, tag.name, 1, index),
      (item, index) => valueKey(item, tag, tag.name, index));
  } else if (tag.dataType && definition && !hasStringValue) {
    const declared = declaredValueRow(
      undefined,
      tag.dataType,
      tag.dimensions ?? [],
      tag,
      tag.name,
      0,
      dataTypeMap,
      new Set()
    );
    value = declared.value ?? value;
    forceMask = declared.forceMask ?? forceMask;
    children = declared.children;
  }

  return {
    id: rowId(tag, tag.name),
    tag,
    name: tag.name,
    depth: 0,
    value,
    forceMask,
    style,
    dataType,
    description: tag.description,
    constant: tag.constant,
    topLevel: true,
    children,
  };
}

/** Sparse expanded branches contribute counts; unopened siblings never allocate row wrappers. */
function visibleChildren(parent: TagTableRow, expanded: ReadonlyMap<string, TagTableRow>): RowSequence {
  const children = childRows(parent);
  const branches = [...expanded.values()].filter(row => row.parentId === parent.id)
    .sort((left, right) => left.siblingIndex! - right.siblingIndex!)
    .map(row => ({ index: row.siblingIndex!, rows: visibleChildren(row, expanded) }));
  const locate = (index: number): { rows: RowSequence; index: number } => {
    let removed = 0;
    for (const branch of branches) {
      const start = branch.index + 1 + removed;
      if (index < start) break;
      if (index < start + branch.rows.length) return { rows: branch.rows, index: index - start };
      removed += branch.rows.length;
    }
    return { rows: children, index: index - removed };
  };
  return { length: children.length + branches.reduce((count, branch) => count + branch.rows.length, 0),
    at(index) { const child = locate(index); return child.rows.at(child.index); },
    keyAt(index) { const child = locate(index); return child.rows.keyAt(child.index); } };
}

function extraCell(tag: NormalizedTag, column: ColumnDefinition<NormalizedTag>): ReactNode {
  if (column.render) return column.render(tag);
  const value = (tag as unknown as Record<string, unknown>)[column.key];
  return value == null ? EMPTY_VALUE : String(value);
}

/**
 * Studio 5000-style tag grid with expandable structure and array rows.
 */
export function TagTable({
  tags,
  dataTypes = EMPTY_DATA_TYPES,
  className = '',
  onTagSelect,
  extraColumns = [],
  getRowStyle,
}: TagTableProps) {
  const [expanded, setExpanded] = useState<Map<string, TagTableRow>>(() => new Map());
  const dataTypeMap = useMemo(() => new Map(dataTypes.map(type => [type.name, type])), [dataTypes]);
  const columns = useMemo<ContinuousColumn<NormalizedTag>[]>(() => [
    { key: 'name', label: 'Name', value: tag => tag.name },
    { key: 'value', label: 'Value' }, { key: 'forceMask', label: 'Force Mask' },
    { key: 'radix', label: 'Style', value: tag => tag.radix },
    { key: 'dataType', label: 'Data Type', value: tag => tag.dataType },
    { key: 'description', label: 'Description', value: tag => tag.description },
    { key: 'constant', label: 'Constant', value: tag => tag.constant },
    ...extraColumns.map(column => ({ key: `extra:${column.key}`, label: column.header,
      value: column.sortable === false || payloadFields.has(String(column.sortKey ?? column.key).split('.')[0].toLowerCase())
        ? undefined : (tag: NormalizedTag) => {
        const value = extraMetadata(tag, column);
        return Array.isArray(value) ? value.join(',')
          : typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' ? value : undefined;
      }, style: column.headerStyle })),
  ], [extraColumns]);
  const metadata = useMemo(() => (tag: NormalizedTag) => [...headerFields.map(field => tag[field]),
    ...extraColumns.map(column => extraMetadata(tag, column))], [extraColumns]);
  const { filtered, query, setQuery, sort, setSort } = useMetadataRows({ rows: tags, getKey: tagKey, searchValues: metadata, columns });
  const active = [...expanded.values()].find(row => row.topLevel);
  const activeIndex = active ? filtered.indexOf(active.tag) : -1;
  useEffect(() => { if (active && activeIndex < 0) setExpanded(new Map()); }, [active, activeIndex]);
  const expandedRows = useMemo(() => active && activeIndex >= 0 ? visibleChildren(active, expanded) : undefined,
    [active, activeIndex, expanded]);
  const limited = expandedRows && expandedRows.length > DEFAULT_PARSER_RESOURCE_LIMITS.maxXmlNodes;
  const descendants = limited ? undefined : expandedRows;
  const rowAt = (index: number) => {
    if (activeIndex >= 0 && descendants && index > activeIndex && index <= activeIndex + descendants.length)
      return descendants.at(index - activeIndex - 1);
    const rootIndex = activeIndex >= 0 && descendants && index > activeIndex ? index - descendants.length : index;
    return buildTagRow(filtered[rootIndex], dataTypeMap);
  };
  const indexKey = (index: number) => {
    if (activeIndex >= 0 && descendants && index > activeIndex && index <= activeIndex + descendants.length)
      return descendants.keyAt(index - activeIndex - 1);
    const rootIndex = activeIndex >= 0 && descendants && index > activeIndex ? index - descendants.length : index;
    return tagKey(filtered[rootIndex]);
  };
  const toggleExpanded = (row: TagTableRow) => setExpanded(current => {
    if (row.topLevel) return current.has(row.id) ? new Map() : new Map([[row.id, row]]);
    const next = new Map(current);
    if (!next.has(row.id)) next.set(row.id, row);
    else {
      const removed = new Set([row.id]);
      for (const child of next.values()) if (child.parentId && removed.has(child.parentId)) removed.add(child.id);
      for (const id of removed) next.delete(id);
    }
    return next;
  });
  return <ContinuousTable<TagTableRow> className={`tag-table-container ${className}`} label="Tags" count={filtered.length + (descendants?.length ?? 0)}
    rowAt={rowAt} getKey={row => row.id} getIndexKey={indexKey} columns={columns.map(column => ({ key: column.key, label: column.label, style: column.style,
      value: column.value ? (row: TagTableRow) => column.value!(row.tag) : undefined }))}
    sort={sort} onSort={setSort}
    scrollResetKey={`${query}:${sort.key}:${sort.ascending}`}
    toolbar={<><MetadataSearch query={query} onChange={setQuery} label="Filter tags..." count={filtered.length} total={tags.length} />
      {limited && <span role="status">The expanded member list exceeds the display limit. Use Raw to inspect its source.</span>}</>}
    renderRows={(row, index) => {
      const open = expanded.has(row.id);
      const children = typeof row.children === 'function' || row.children.length > 0;
      return <tr data-tag-path={row.name} data-tag-depth={row.depth}
        style={combineStyles(getDefaultRowStyle(index, !!onTagSelect), getRowStyle?.(row.tag, index))}
        onClick={() => onTagSelect?.(row.tag)}>
        <td style={combineStyles(tableStyles.cell, tableStyles.monoCell)}>
          <div style={{ display: 'flex', alignItems: 'center', paddingLeft: row.depth * 20 }}>
            {children ? <button type="button" aria-label={`${open ? 'Collapse' : 'Expand'} ${row.name}`} aria-expanded={open}
              onClick={event => { event.stopPropagation(); toggleExpanded(row); }}
              style={{ width: 18, flexShrink: 0, padding: 0, border: 0, background: 'transparent', color: 'inherit', cursor: 'pointer' }}>{open ? '▾' : '▸'}</button>
              : <span aria-hidden="true" style={{ display: 'inline-block', width: 18 }} />}
            <span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{row.name}</span>
          </div>
        </td>
        {[row.value, row.forceMask, row.style, row.dataType, row.description].map((value, position) =>
          <td key={position} style={tableStyles.cell}>{value ?? EMPTY_VALUE}</td>)}
        <td style={tableStyles.cell}>{row.topLevel && <input type="checkbox" aria-label={`Constant ${row.name}`} checked={row.constant === true} readOnly disabled />}</td>
        {extraColumns.map(column => <td key={column.key} style={combineStyles(tableStyles.cell, column.cellStyle)}>{extraCell(row.tag, column)}</td>)}
      </tr>;
    }} />;
}

export default TagTable;
