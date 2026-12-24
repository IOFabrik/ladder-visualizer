import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { projectItems } from './browse';
import { comparisonItems } from './compare';
import { errorMessage, ItemView, type Item } from './ItemView';
import { openFolder, openText, type Project } from './project';
import exampleSource from '../examples/ACDTestsWithAOI.L5X?raw';

type Side = 'previous' | 'current';
interface Slot { project?: Project; loading?: boolean; error?: string }

export default function App() {
  const [slots, setSlots] = useState<Record<Side, Slot>>(() => ({
    previous: {}, current: { project: openText('ACDTestsWithAOI.L5X', exampleSource) },
  }));
  // A slower, older read must not replace a newer choice.
  const reads = useRef({ previous: 0, current: 0 });
  const update = (side: Side, slot: Slot) => setSlots(value => ({ ...value, [side]: slot }));
  const open = async (side: Side, event: ChangeEvent<HTMLInputElement>, read: (files: File[]) => Promise<Project>) => {
    const files = [...event.currentTarget.files ?? []];
    event.currentTarget.value = '';
    if (!files.length) return;
    const job = ++reads.current[side];
    update(side, { loading: true });
    const slot = await read(files).then((project): Slot => ({ project }), (error): Slot => ({ error: errorMessage(error) }));
    if (job === reads.current[side]) update(side, slot);
  };
  const { previous, current } = slots;
  return <div className="demo ladder-visualizer">
    <header>
      <h1>Ladder visualizer</h1>
      {(['current', 'previous'] as const).map(side => <fieldset key={side}>
        <legend>{side === 'current' ? 'Project' : 'Compare with'}</legend>
        <label>{side === 'current' ? 'Open project file' : 'Compare with file'}
          <input type="file" accept=".l5x,.L5X" onChange={event => void open(side, event,
            async ([file]) => openText(file.name, await file.text()))} /></label>
        <label>{side === 'current' ? 'Open preview folder' : 'Compare with folder'}
          <input type="file" {...{ webkitdirectory: '' }} multiple onChange={event => void open(side, event, openFolder)} /></label>
        {slots[side].project && <output>{slots[side].project.name}</output>}
        {slots[side].loading && <output>Loading...</output>}
        {slots[side].error && <p role="alert">{slots[side].error}</p>}
        {side === 'previous' && previous.project && <button onClick={() => { reads.current.previous++; update('previous', {}); }}>Stop comparing</button>}
      </fieldset>)}
    </header>
    {current.project && <div className="demo-body">
      {previous.project ? <Comparison previous={previous.project} current={current.project} /> : <Browse project={current.project} />}
    </div>}
  </div>;
}

function Browse({ project }: { project: Project }) {
  const items = useMemo(() => projectItems(project), [project]);
  return <ItemView items={items} empty="This project has no items to show." />;
}

function Comparison({ previous, current }: { previous: Project; current: Project }) {
  const [result, setResult] = useState<{ items?: Item[]; error?: string }>({});
  useEffect(() => {
    const abort = new AbortController();
    setResult({});
    comparisonItems(previous, current, abort.signal).then(
      items => { if (!abort.signal.aborted) setResult({ items }); },
      error => { if (!abort.signal.aborted) setResult({ error: errorMessage(error) }); },
    );
    return () => abort.abort();
  }, [previous, current]);
  if (result.error) return <main className="demo-content"><p role="alert">{result.error}</p></main>;
  return result.items ? <ItemView items={result.items} empty="No changes in the compared fields." />
    : <main className="demo-content"><p role="status">Comparing...</p></main>;
}
