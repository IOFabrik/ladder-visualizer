import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ConfigurationTable, parseDocumentString } from '../src';
import '../src/styles/index.css';
import source from '../tests/fixtures/l5x/configuration/motion-message-v34.L5X?raw';

function controllerOf(xml: string) {
  const resource = parseDocumentString(xml).data?.resources.find(item => item.kind === 'controller');
  if (resource?.kind !== 'controller') throw new Error('The configuration fixture has no controller.');
  return resource.data;
}
const previous = controllerOf(source);
// Controlled comparison deltas, not a second Studio export.
const current = controllerOf(source.replace('HomePosition="16.0"', 'HomePosition="20.0" FutureAttribute=""')
  .replace('CoarseUpdatePeriod="3000"', 'CoarseUpdatePeriod="4000"')
  .replace('ServiceCode="16#0003"', 'ServiceCode="16#0004"'));

function Preview() {
  const [selected, setSelected] = useState(0);
  const [compare, setCompare] = useState(false);
  const [dark, setDark] = useState(false);
  const controller = compare ? current : previous;
  return <main className={dark ? 'ladder-visualizer-dark' : ''} style={{
    padding: 16, minHeight: '100vh', boxSizing: 'border-box', fontFamily: 'sans-serif',
    background: 'var(--table-cell-bg, white)', color: 'var(--table-cell-text, #222)',
  }}>
    <h1>Configuration attributes</h1>
    <p>Studio v34 export examples. Comparison changes are synthetic.</p>
    <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 16 }}>
      <label>Tag <select value={selected} onChange={event => setSelected(Number(event.target.value))}>
        {controller.tags.map((tag, index) => <option key={index} value={index}>{tag.name}</option>)}
      </select></label>
      <label><input type="checkbox" checked={compare} onChange={event => setCompare(event.target.checked)} /> Compare example changes</label>
      <label><input type="checkbox" checked={dark} onChange={event => setDark(event.target.checked)} /> Dark theme</label>
    </div>
    <section aria-label="Configuration inspector">
      <h2>{controller.tags[selected].name}</h2>
      <ConfigurationTable key={selected} data={controller.tags[selected].data}
        previousData={previous.tags[selected].data} compare={compare} />
    </section>
  </main>;
}

createRoot(document.getElementById('root')!).render(<Preview />);
