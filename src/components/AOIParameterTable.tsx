import type { AOIParameter } from '../types';
import type { ColumnDefinition } from './table';
import { MetadataTable, type ContinuousColumn } from './table/ContinuousTable';

export interface AOIParameterTableProps {
  /** Array of parameters to display */
  parameters: AOIParameter[];
  /** Optional CSS class name */
  className?: string;
  /** Callback when a parameter is selected */
  onParameterSelect?: (param: AOIParameter) => void;
}

/** Windows 10 style checkbox */
function Checkbox({ checked }: { checked: boolean }) {
  return (
    <span
      style={{
        display: 'inline-block',
        width: '13px',
        height: '13px',
        border: '1px solid #999',
        borderRadius: '2px',
        backgroundColor: checked ? '#0078d4' : '#fff',
        position: 'relative',
        verticalAlign: 'middle',
      }}
    >
      {checked && (
        <span
          style={{
            position: 'absolute',
            left: '3px',
            top: '0px',
            width: '4px',
            height: '8px',
            border: 'solid #fff',
            borderWidth: '0 2px 2px 0',
            transform: 'rotate(45deg)',
          }}
        />
      )}
    </span>
  );
}

/** Column definitions for AOIParameterTable */
const AOI_PARAMETER_COLUMNS: ColumnDefinition<AOIParameter>[] = [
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
    key: 'usage',
    header: 'Usage',
    render: (param) => param.usage,
  },
  {
    key: 'required',
    header: 'Required',
    render: (param) => param.required === undefined ? '-' : <Checkbox checked={param.required} />,
  },
  {
    key: 'visible',
    header: 'Visible',
    render: (param) => param.visible === undefined ? '-' : <Checkbox checked={param.visible} />,
  },
  {
    key: 'externalAccess',
    header: 'Access',
    render: (param) => param.externalAccess ?? '-',
  },
  {
    key: 'description',
    header: 'Description',
    sortable: false,
    truncate: true,
    render: (param) => param.description ?? '-',
  },
];

/** Fields to include in filter search */
const METADATA_FIELDS: (keyof AOIParameter)[] = ['name', 'tagType', 'dataType', 'usage', 'radix', 'dimensions', 'required', 'visible', 'constant', 'externalAccess', 'description'];

/**
 * React component that renders a sortable, filterable table of AOI parameters.
 */
export function AOIParameterTable({
  parameters,
  className = '',
  onParameterSelect,
}: AOIParameterTableProps) {
  return (
    <MetadataTable<AOIParameter>
      rows={parameters}
      getKey={value => value.name}
      columns={AOI_PARAMETER_COLUMNS.map(column => ({ key: column.key, label: column.header,
        value: column.sortable === false ? undefined : value => {
          const field = value[column.key as keyof AOIParameter];
          return Array.isArray(field) ? field.join(',')
            : typeof field === 'string' || typeof field === 'number' || typeof field === 'boolean' ? field : undefined;
        }, render: column.render,
      } satisfies ContinuousColumn<AOIParameter>))}
      searchValues={value => METADATA_FIELDS.map(field => value[field])}
      label="Parameters"
      onSelect={onParameterSelect}
      className={className}
    />
  );
}
