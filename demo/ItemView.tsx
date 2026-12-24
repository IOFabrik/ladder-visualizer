import { useEffect, useState, type ReactNode } from 'react';

export interface Item {
  id: string;
  group: string;
  name: string;
  load: (signal: AbortSignal) => Promise<ReactNode>;
}

/** A list of items beside the content of the selected one. */
export function ItemView({ items, empty }: { items: readonly Item[]; empty: string }) {
  const [selectedId, setSelectedId] = useState<string>();
  const [content, setContent] = useState<ReactNode>();
  const selected = items.find(item => item.id === selectedId) ?? items[0];
  useEffect(() => {
    if (!selected) return;
    const abort = new AbortController();
    setContent(<p role="status">Loading...</p>);
    selected.load(abort.signal).then(
      value => { if (!abort.signal.aborted) setContent(value); },
      error => { if (!abort.signal.aborted) setContent(<p role="alert">{errorMessage(error)}</p>); },
    );
    return () => abort.abort();
  }, [selected]);
  if (!selected) return <main className="demo-content"><p>{empty}</p></main>;
  return <>
    <nav className="demo-items" aria-label="Project items">
      {[...new Set(items.map(item => item.group))].map(group => <section key={group}>
        <h2>{group}</h2>
        {items.filter(item => item.group === group).map(item =>
          <button key={item.id} aria-pressed={item === selected} onClick={() => setSelectedId(item.id)}>{item.name}</button>)}
      </section>)}
    </nav>
    <main className="demo-content" aria-label={selected.name} key={selected.id}>{content}</main>
  </>;
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
