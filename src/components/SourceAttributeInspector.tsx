import { useMemo, useState } from 'react';
import type { PlcDocument, PlcSourceElement } from '../types';
import { findSourceElement } from '../source-elements';
import { AttributeTable, type AttributeTableProps } from './AttributeTable';
import { tableStyles } from './table/tableStyles';

export interface SourceAttributeInspectorProps extends Pick<AttributeTableProps, 'pinName'> {
  document?: PlcDocument;
  /** Partial selected XML projection. Its paths are local to this projection, not original-file positions. */
  sourceElements?: readonly PlcSourceElement[];
  /** Original normalized object. Without a document, inspect normalized properties. */
  value?: object;
  /** Explicit location; otherwise uses value, or the export root when neither is supplied. */
  initialPath?: string;
  /** Show only the selected table; omit the source browser. Defaults to false. */
  tableOnly?: boolean;
  className?: string;
}

const label = (element: PlcSourceElement) => element.attributes.Name
  ? `${element.name}: ${element.attributes.Name}` : element.name;

/** Browse any exported element's attributes without a list of supported entity/field names. */
export function SourceAttributeInspector({ document, sourceElements, value, initialPath, tableOnly = false, pinName, className }: SourceAttributeInspectorProps) {
  const startPath = useMemo(() => initialPath ?? (value ? findSourceElement(document, value)?.sourcePath : undefined), [document, value, initialPath]);
  const [selection, setSelection] = useState<{ document?: PlcDocument; elements?: readonly PlcSourceElement[]; value?: object; path: string }>();
  const [filter, setFilter] = useState('');
  const [visibleCount, setVisibleCount] = useState(50);
  const elements = sourceElements ?? document?.sourceElements;
  const selectedPath = !tableOnly && selection?.document === document && selection?.elements === elements && selection?.value === value ? selection?.path : undefined;
  const selected = elements?.find(element => element.sourcePath === (selectedPath ?? startPath))
    ?? (!value && !initialPath ? elements?.[0] : undefined);
  const query = filter.toLowerCase();
  const choices = useMemo(() => tableOnly ? [] : elements?.filter(element => query
    ? `${label(element)} ${element.sourcePath}`.toLowerCase().includes(query)
    : element.parentPath === selected?.sourcePath) ?? [], [elements, query, selected?.sourcePath, tableOnly]);
  const select = (path: string) => { setSelection({ document, elements, value, path }); setFilter(''); setVisibleCount(50); };

  if (!document && !sourceElements && value) return <NormalizedProperties value={value} className={className} pinName={pinName} />;
  if (!selected) return <p className={className} style={tableStyles.countText}>Exported attributes are unavailable for this selection.</p>;

  const table = <AttributeTable key={selected.sourcePath} attributes={selected.attributes}
    label={`${label(selected)} attributes`} pinName={pinName} className={tableOnly ? className : undefined} />;
  if (tableOnly) return table;

  return <section aria-label="Exported attributes" className={className}
    style={{ height: '100%', minHeight: 0, display: 'flex', flexDirection: 'column', gap: 12, overflow: 'auto' }}>
    <div>
      <h3 style={{ ...tableStyles.countText, fontWeight: 600, margin: '0 0 4px' }}>{label(selected)}</h3>
      <div style={{ ...tableStyles.countText, overflowWrap: 'anywhere' }}>{selected.sourcePath}</div>
    </div>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, flex: 1, minHeight: 0 }}>
      <nav aria-label="Exported elements" style={{ flex: '1 1 220px', minWidth: 0, maxHeight: 400, overflow: 'auto' }}>
        <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
          <button type="button" disabled={!selected.parentPath} onClick={() => select(selected.parentPath!)}>Parent element</button>
          <button type="button" onClick={() => select(elements![0].sourcePath)}>Export root</button>
        </div>
        <input aria-label="Find exported element" placeholder="Find exported element..." value={filter}
          style={{ ...tableStyles.filterInput, boxSizing: 'border-box', maxWidth: '100%' }}
          onChange={event => { setFilter(event.target.value); setVisibleCount(50); }} />
        <p style={tableStyles.countText}>{Math.min(visibleCount, choices.length)} of {choices.length} {query ? 'matching elements' : 'child elements'}</p>
        <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {choices.slice(0, visibleCount).map(element => <li key={element.sourcePath}>
            <button type="button" onClick={() => select(element.sourcePath)} style={{
              ...tableStyles.cell, textAlign: 'left', width: '100%', cursor: 'pointer', overflowWrap: 'anywhere',
            }}>
              {label(element)}
              <small style={{ display: 'block', opacity: 0.75 }}>{element.sourcePath}</small>
            </button>
          </li>)}
        </ul>
        {choices.length > visibleCount && <button type="button" onClick={() => setVisibleCount(count => count + 50)}>Show next 50</button>}
      </nav>
      <div style={{ flex: '3 1 400px', minWidth: 0, minHeight: 280 }}>
        {table}
      </div>
    </div>
  </section>;
}


/** Predefined types have no exported XML, so they show normalized values, never invented XML attributes.
 * Nested collections mount only when opened, so large controllers stay cheap.
 */
function NormalizedProperties({ value, className, pinName }: { value: object; className?: string } & Pick<AttributeTableProps, 'pinName'>) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const attributes: Record<string, string> = Object.create(null);
  const children: [string, object][] = [];
  for (const [name, item] of Object.entries(value)) {
    if (item instanceof Date) attributes[name] = Number.isNaN(item.getTime()) ? String(item) : item.toISOString();
    else if (item && typeof item === 'object') children.push([name, item]);
    else if (['string', 'boolean', 'number'].includes(typeof item)) attributes[name] = String(item);
  }
  return <section className={className} aria-label="Normalized properties" style={{ height: '100%', overflow: 'auto' }}>
    <p style={tableStyles.countText}>Normalized properties</p>
    <div style={{ height: 280 }}><AttributeTable attributes={attributes} label="Normalized properties" pinName={pinName} /></div>
    {children.map(([name, child]) => <details key={name} onToggle={event => {
      const open = event.currentTarget.open;
      setExpanded(previous => { const next = new Set(previous); if (open) next.add(name); else next.delete(name); return next; });
    }}>
      <summary>{name}</summary>
      {expanded.has(name) && <NormalizedProperties value={child} pinName={pinName} />}
    </details>)}
  </section>;
}
