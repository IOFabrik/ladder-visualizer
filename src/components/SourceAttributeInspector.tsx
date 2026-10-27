import { useMemo, useState } from 'react';
import type { PlcDocument, PlcSourceElement } from '../types';
import { AttributeTable } from './AttributeTable';
import { tableStyles } from './table/tableStyles';

export interface SourceAttributeInspectorProps {
  document: PlcDocument;
  /** Initial location in this document. Defaults to the export envelope. */
  initialPath?: string;
  className?: string;
}

const label = (element: PlcSourceElement) => element.attributes.Name
  ? `${element.name}: ${element.attributes.Name}` : element.name;

/** Browse any exported element's attributes without a list of supported entity/field names. */
export function SourceAttributeInspector({ document, initialPath, className }: SourceAttributeInspectorProps) {
  const [selectedPath, setSelectedPath] = useState(initialPath);
  const [filter, setFilter] = useState('');
  const [visibleCount, setVisibleCount] = useState(50);
  const { elements, byPath, children } = useMemo(() => {
    const elements = document.sourceElements ?? [];
    const byPath = new Map(elements.map(element => [element.sourcePath, element]));
    const children = new Map<string, PlcSourceElement[]>();
    for (const element of elements) {
      if (!element.parentPath) continue;
      const siblings = children.get(element.parentPath) ?? [];
      siblings.push(element);
      children.set(element.parentPath, siblings);
    }
    return { elements, byPath, children };
  }, [document.sourceElements]);
  const selected = byPath.get(selectedPath ?? '') ?? elements[0];
  const query = filter.toLowerCase();
  const choices = query ? elements.filter(element => `${label(element)} ${element.sourcePath}`.toLowerCase().includes(query))
    : children.get(selected?.sourcePath) ?? [];
  const select = (path: string) => { setSelectedPath(path); setFilter(''); setVisibleCount(50); };

  if (!selected) return <p className={className} style={tableStyles.countText}>Exported attributes are unavailable for this document.</p>;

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
          <button type="button" onClick={() => select(elements[0].sourcePath)}>Export root</button>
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
        <AttributeTable key={selected.sourcePath} attributes={selected.attributes} label={`${label(selected)} attributes`} />
      </div>
    </div>
  </section>;
}
