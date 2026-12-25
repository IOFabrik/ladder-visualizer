import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { FBDDiagram } from '../../src/components';
import '../../src/styles/index.css';
import levelControlFixture from '../fixtures/l5x/fbd-level-control-v35.L5X?raw';
import elementFixture from '../fixtures/l5x/fbd-render-elements-v35.L5X?raw';
import { withFunctionElement } from '../fixtures/fbdRenderElements';
import { createFBDBenchmarkBody } from '../fixtures/fbdBenchmark';
import { parseController } from '../parse-controller';

const query = new URLSearchParams(window.location.search);
const fixture = query.get('fixture') ?? 'level-control';
const body = fixture === 'benchmark'
  ? createFBDBenchmarkBody()
  : (() => {
    const showElements = fixture === 'elements';
    const source = showElements ? withFunctionElement(elementFixture) : levelControlFixture;
    const routineName = showElements ? 'Elements' : 'MainFBD';
    const result = parseController(source);
    const parsedBody = result.data?.programs[0]?.routines.find(
      (routine) => routine.name === routineName,
    )?.fbd;
    if (!parsedBody) throw new Error(`The ${routineName} fixture did not produce an FBD body.`);
    return parsedBody;
  })();

const sheetIndex = Number(query.get('sheet') ?? '0');
const dark = query.get('theme') === 'dark';
const onlyRenderVisibleElements = query.get('cull') === '1';
const renderStartedAt = performance.now();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <div id="stage" className={dark ? 'ladder-visualizer-dark' : ''} style={{ background: 'var(--lv-bg-primary)' }}>
      <FBDDiagram
        body={body}
        sheetIndex={sheetIndex}
        width={1240}
        height={780}
        onlyRenderVisibleElements={onlyRenderVisibleElements}
      />
    </div>
  </StrictMode>
);

if (fixture === 'benchmark') {
  const markReady = () => {
    if (document.querySelectorAll('.react-flow__node').length === 150) {
      document.documentElement.dataset.fbdRenderMs = String(performance.now() - renderStartedAt);
      document.documentElement.dataset.fbdReady = 'true';
      return;
    }
    requestAnimationFrame(markReady);
  };
  requestAnimationFrame(markReady);
}
