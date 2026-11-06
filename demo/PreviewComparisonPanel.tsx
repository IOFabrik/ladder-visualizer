import { useEffect, useMemo, useRef, useState } from 'react';
import { buildInlineDiffModel, compareExplodedPreviews, InlineDiffRung, openExplodedPreview } from '../src';
import type { AffectedPreviewRoutine, ExplodedPreviewRevision } from '../src';
import { previewFolderSource } from './preview-folder';

type Side = 'previous' | 'current';
type Job = { generation: number; abort?: AbortController };
interface Selection { name?: string; revision?: ExplodedPreviewRevision; loading: boolean; error?: string }
const names = { previous: 'Previous', current: 'Current' };

/** Pair inputs have independent jobs; leaving this panel invalidates both. */
export function PreviewComparisonPanel() {
  const [sides, setSides] = useState<Record<Side, Selection>>({ previous: { loading: false }, current: { loading: false } });
  const jobs = useRef<Record<Side, Job>>({ previous: { generation: 0 }, current: { generation: 0 } });
  const [selectedRoutine, setSelectedRoutine] = useState<AffectedPreviewRoutine | null>(null);
  useEffect(() => () => {
    for (const side of ['previous', 'current'] as const) {
      const previous = jobs.current[side];
      jobs.current[side] = { generation: previous.generation + 1 };
      previous.abort?.abort();
    }
  }, []);

  const select = async (side: Side, event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = '';
    if (!files.length) return;
    setSelectedRoutine(null);
    const previous = jobs.current[side], job = { generation: previous.generation + 1, abort: new AbortController() };
    jobs.current[side] = job; previous.abort?.abort();
    const isCurrent = () => jobs.current[side].generation === job.generation && !job.abort.signal.aborted;
    const patch = (value: Partial<Selection>) => {
      if (isCurrent()) setSides(current => isCurrent() ? { ...current, [side]: { ...current[side], ...value } } : current);
    };
    patch({ name: undefined, revision: undefined, error: undefined, loading: true });
    try {
      const folder = previewFolderSource(files); patch({ name: folder.name });
      const revision = await openExplodedPreview(folder.source, { signal: job.abort.signal });
      // Retain failed opens too: readable originals and the healthy side remain owned here.
      patch({ revision, error: revision.parseResult.success ? undefined
        : revision.diagnostics.map(issue => `${issue.path}: ${issue.message}`).join('\n') || 'This revision is unavailable.' });
    } catch (error) { patch({ error: error instanceof Error ? error.message : 'Failed to open preview folder' }); }
    finally { patch({ loading: false }); }
  };

  const previous = sides.previous.revision, current = sides.current.revision;
  const comparison = useMemo(() => previous && current ? compareExplodedPreviews(previous, current) : undefined, [previous, current]);
  const affected = comparison?.affectedRoutines ?? [];
  const focused = affected.length === 1 ? affected[0] : selectedRoutine && affected.includes(selectedRoutine) ? selectedRoutine : null;
  const rows = useMemo(() => {
    if (!focused || focused.diff.bodyComparison === 'unavailable' || focused.diff.routineType !== 'RLL') return [];
    const diff = focused.diff;
    const alignment = diff.rungAlignment ?? (diff.kind === 'added' ? diff.newRoutine?.rungs.map(newRung => ({ oldRung: undefined, newRung }))
      : diff.kind === 'removed' ? diff.oldRoutine?.rungs.map(oldRung => ({ oldRung, newRung: undefined })) : undefined) ?? [];
    return alignment.map(pair => buildInlineDiffModel(pair));
  }, [focused]);
  const selected = focused?.current ?? focused?.previous;
  const total = (counts: { added: number; removed: number; modified: number }) => counts.added + counts.removed + counts.modified;
  const controllerChanges = comparison?.typed?.controllerInfo.changes.length ?? 0;
  return <section aria-label="Preview comparison" style={{ flex: 1, minHeight: 0, overflow: 'auto', padding: 16 }}>
    <h2>Compare preview folders</h2>
    <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
      {(['previous', 'current'] as const).map(side => <fieldset key={side} aria-label={`${names[side]} revision`} style={{ flex: 1, minWidth: 240 }}>
        <legend>{names[side]}</legend>
        <label>{names[side]} preview folder <input type="file" aria-label={`${names[side]} preview folder`} {...{ webkitdirectory: '' }} multiple onChange={event => { void select(side, event); }} /></label>
        {sides[side].name && <p>{sides[side].name}</p>}
        {sides[side].loading ? <p role="status" aria-label={`Loading ${side} revision`}>Loading {side} revision...</p>
          : sides[side].revision && <p>{sides[side].revision.parseResult.success ? 'Ready' : 'Unavailable'}</p>}
        {sides[side].error && <pre role="alert" style={{ whiteSpace: 'pre-wrap' }}>{sides[side].error}</pre>}
      </fieldset>)}
    </div>
    <section aria-label="Supported project summary">
      <h3>Supported project changes</h3>
      {!comparison ? <p>Select both revision folders.</p> : !comparison.typed ? <p>Supported comparison is unavailable.</p>
        : comparison.typed.summary.totalChanges === 0 && !controllerChanges ? <p>No supported logic changes</p>
          : <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>{summaryKinds.map(kind => {
            const count = total(comparison.typed!.summary[kind]);
            return count ? <p key={kind}>{namesForSummary[kind]} changed: {count}</p> : null;
          })}{controllerChanges > 0 && <p>Controller properties changed: {controllerChanges}</p>}</div>}
      {comparison && <p>Comparison covers supported fields. It does not establish whole-project equivalence or Studio importability.</p>}
    </section>
    {affected.length > 1 && <nav aria-label="Changed routines">{affected.map((item, index) => {
      const selection = item.current ?? item.previous;
      return <button key={index} disabled={!selection} onClick={() => setSelectedRoutine(item)}>{selection ? `${ownerNames[selection.owner.kind]} ${selection.owner.data.name} / ${item.diff.name}` : item.diff.name}</button>;
    })}</nav>}
    {focused && selected && <section aria-label="Focused routine">
      <h3>{ownerNames[selected.owner.kind]} {selected.owner.data.name} / {selected.routine.data.name}</h3>
      <p>Previous instructions are red; current instructions are green. Unchanged rungs retain surrounding context.</p>
      {focused.diff.bodyComparison === 'unavailable' ? <p>Routine body comparison is unavailable.</p>
        : rows.length ? <div style={{ overflowX: 'auto' }}>{rows.map((model, index) => <InlineDiffRung key={index} model={model}
          instructionContext={current?.parseResult.context ?? previous?.parseResult.context} />)}</div>
          : <p>Ladder visualization is unavailable for this routine.</p>}
    </section>}
  </section>;
}
const namesForSummary = { programs: 'Programs', parameters: 'Parameters', tasks: 'Tasks', routines: 'Routines', rungs: 'Rungs', tags: 'Tags', dataTypes: 'Data types', aois: 'Add-on instructions', modules: 'Modules' };
const summaryKinds = Object.keys(namesForSummary) as Array<keyof typeof namesForSummary>;
const ownerNames = { program: 'Program', aoi: 'AOI' };
