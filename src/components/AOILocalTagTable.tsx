import type { AOILocalTag } from '../types';
import type { ColumnDefinition } from './table';
import { MetadataTable, type ContinuousColumn } from './table/ContinuousTable';

export interface AOILocalTagTableProps {
  /** Array of local tags to display */
  localTags: AOILocalTag[];
  /** Optional CSS class name */
  className?: string;
  /** Callback when a local tag is selected */
  onTagSelect?: (tag: AOILocalTag) => void;
}

/** Column definitions for AOILocalTagTable */
const AOI_LOCAL_TAG_COLUMNS: ColumnDefinition<AOILocalTag>[] = [
  {
    key: 'name',
    header: 'Name',
    mono: true,
  },
  {
    key: 'dataType',
    header: 'Data Type',
    mono: true,
  },
  {
    key: 'dimensions',
    header: 'Dimensions',
    render: (tag) => (tag.dimensions ? `[${tag.dimensions}]` : '-'),
  },
  {
    key: 'radix',
    header: 'Style',
    render: (tag) => tag.radix ?? '-',
  },
  {
    key: 'externalAccess',
    header: 'Access',
    render: (tag) => tag.externalAccess ?? '-',
  },
  {
    key: 'description',
    header: 'Description',
    sortable: false,
    truncate: true,
    render: (tag) => tag.description ?? '-',
  },
];

/** Fields to include in filter search */
const METADATA_FIELDS: (keyof AOILocalTag)[] = ['name', 'dataType', 'dimensions', 'radix', 'externalAccess', 'description'];

/**
 * React component that renders a sortable, filterable table of AOI local tags.
 */
export function AOILocalTagTable({
  localTags,
  className = '',
  onTagSelect,
}: AOILocalTagTableProps) {
  return (
    <MetadataTable<AOILocalTag>
      rows={localTags}
      getKey={value => value.name}
      columns={AOI_LOCAL_TAG_COLUMNS.map(column => ({ key: column.key, label: column.header,
        value: column.sortable === false ? undefined : value => {
          const field = value[column.key as keyof AOILocalTag];
          return Array.isArray(field) ? field.join(',')
            : typeof field === 'string' || typeof field === 'number' || typeof field === 'boolean' ? field : undefined;
        }, render: column.render,
      } satisfies ContinuousColumn<AOILocalTag>))}
      searchValues={value => METADATA_FIELDS.map(field => value[field])}
      label="Local tags"
      onSelect={onTagSelect}
      className={className}
    />
  );
}
