import type { NormalizedConfigurationTagValue, NormalizedTagData } from '../types';
import { AttributeTable, type AttributeTableProps } from './AttributeTable';
import { tableStyles } from './table/tableStyles';

export interface ConfigurationTableProps extends Pick<AttributeTableProps, 'pinName'> {
  data?: readonly NormalizedTagData[];
  previousData?: readonly NormalizedTagData[];
  compare?: boolean;
  className?: string;
}

function configurations(data: readonly NormalizedTagData[] = []) {
  const records = new Map<string, NormalizedConfigurationTagValue>();
  const occurrences = new Map<string, number>();
  for (const representation of data) {
    for (const value of representation.values) {
      if (value.kind !== 'configuration') continue;
      const family = JSON.stringify([representation.format, value.elementName]);
      const occurrence = occurrences.get(family) ?? 0;
      occurrences.set(family, occurrence + 1);
      records.set(`${family}:${occurrence}`, value);
    }
  }
  return records;
}

/** Attribute tables for tag Data or owner DefaultData; repeated records stay separate. */
export function ConfigurationTable({ data, previousData, compare = false, pinName, className }: ConfigurationTableProps) {
  const current = configurations(data);
  const previous = configurations(compare ? previousData : undefined);
  const keys = [...new Set([...current.keys(), ...previous.keys()])];
  return <div className={className} style={{ height: '100%', overflow: 'auto', minHeight: 0 }}>
    {keys.length === 0 && <p style={tableStyles.countText}>No configuration attributes exported.</p>}
    {keys.map(key => {
      const record = current.get(key) ?? previous.get(key)!;
      return <section key={key} aria-label={record.elementName} style={{ marginBottom: 16 }}>
        <h3 style={{ ...tableStyles.countText, fontWeight: 600 }}>{record.elementName}</h3>
        <div style={{ height: 'min(480px, 65vh)', minHeight: 120 }}>
          <AttributeTable attributes={current.get(key)?.attributes} previousAttributes={previous.get(key)?.attributes}
            compare={compare} pinName={pinName} label={`${record.elementName} attributes`} />
        </div>
      </section>;
    })}
  </div>;
}
