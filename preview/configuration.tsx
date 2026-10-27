import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ConfigurationTable, ProgramNavigator, parseString } from '../src';
import '../src/styles/index.css';
import source from '../tests/fixtures/l5x/configuration/motion-message-v34.L5X?raw';

const previous = parseString(source, 'l5x').data!;
// Controlled comparison deltas, not a second Studio export.
const current = parseString(source.replace('HomePosition="16.0"', 'HomePosition="20.0" FutureAttribute=""')
  .replace('CoarseUpdatePeriod="3000"', 'CoarseUpdatePeriod="4000"')
  .replace('ServiceCode="16#0003"', 'ServiceCode="16#0004"'), 'l5x').data!;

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
    <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
      <aside style={{ flex: '1 1 250px', maxWidth: 360, minHeight: 200 }}>
        <ProgramNavigator controller={controller} programs={[]} selectedItemId={`motion-tag-${selected}`}
          initialExpanded={new Set(['motion-groups', 'motion-tag-1', 'motion-tag-6'])}
          filter={{ showController: false, showAOIs: false, showDataTypes: false, showIO: false }}
          onMotionTagSelect={(_, index) => setSelected(index)} />
      </aside>
      <section aria-label="Configuration inspector" style={{ flex: '3 1 500px', minWidth: 0 }}>
        <h2>{controller.tags[selected].name}</h2>
        <ConfigurationTable key={selected} data={controller.tags[selected].data}
          previousData={previous.tags[selected].data} compare={compare} />
      </section>
    </div>
  </main>;
}

createRoot(document.getElementById('root')!).render(<Preview />);
