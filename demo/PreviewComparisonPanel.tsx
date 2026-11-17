import { useEffect, useMemo, useRef, useState } from 'react';
import { buildInlineDiffModel, compareExplodedPreviews, diffPreviewFiles, InlineDiffRung, openExplodedPreview } from '../src';
import type { AffectedPreviewRoutine, ExplodedPreviewRevision, PreviewFileEvidence, PreviewFilePair } from '../src';
import { previewFolderSource } from './preview-folder';
import { SourceFileComparison } from './SourceFileComparison';
import { focusedPreviewFiles, folderPreviewFileChanges } from './preview-files';

type Side = 'previous' | 'current';
type Job = { generation: number; abort?: AbortController };
interface Selection { name?: string; revision?: ExplodedPreviewRevision; loading: boolean; error?: string }
const names = { previous: 'Previous', current: 'Current' };

/** Pair inputs have independent jobs; leaving this panel invalidates both. */
export function PreviewComparisonPanel({ onBrowse }: { onBrowse?: (revision: ExplodedPreviewRevision, name: string) => void }) {
  const [sides, setSides] = useState<Record<Side, Selection>>({ previous: { loading: false }, current: { loading: false } });
  const jobs = useRef<Record<Side, Job>>({ previous: { generation: 0 }, current: { generation: 0 } });
  const [selectedRoutine, setSelectedRoutine] = useState<AffectedPreviewRoutine | null>(null);
  const [selectedFile, setSelectedFile] = useState<{ file: PreviewFilePair; previous?: ExplodedPreviewRevision; current?: ExplodedPreviewRevision } | null>(null);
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
    setSelectedFile(null);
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
  const bytes = useMemo(() => previous && current ? diffPreviewFiles(previous, current) : undefined, [previous, current]);
  const comparison = useMemo(() => previous && current && bytes
    ? compareExplodedPreviews(previous, current, folderPreviewFileChanges(bytes)) : undefined, [previous, current, bytes]);
  const affected = comparison?.subjects.flatMap(subject => subject.routines) ?? [];
  const focused = affected.length === 1 ? affected[0] : selectedRoutine && affected.includes(selectedRoutine) ? selectedRoutine : null;
  const rows = useMemo(() => {
    if (!focused || focused.diff.bodyComparison === 'unavailable' || focused.diff.routineType !== 'RLL') return [];
    const diff = focused.diff;
    const alignment = diff.rungAlignment ?? (diff.kind === 'added' ? diff.newRoutine?.rungs.map(newRung => ({ oldRung: undefined, newRung }))
      : diff.kind === 'removed' ? diff.oldRoutine?.rungs.map(oldRung => ({ oldRung, newRung: undefined })) : undefined) ?? [];
    return alignment.map(pair => buildInlineDiffModel(pair));
  }, [focused]);
  const selected = focused?.current ?? focused?.previous;
  const focusedFiles = focusedPreviewFiles(comparison, focused ?? undefined);
  const selectFile = (path: string) => {
    // The comparator owns trusted absence. A raw picker can additionally open
    // unchanged captured files; absent bytes here otherwise remain unknown.
    const evidence = (revision?: ExplodedPreviewRevision): PreviewFileEvidence => {
      const entry = revision?.entries.find(entry => entry.path === path);
      const bytes = entry?.state === 'captured' ? revision?.readRaw(path) : undefined;
      return bytes !== undefined ? { state: 'captured', sizeBytes: bytes.byteLength }
        : { state: entry ? 'unreadable' : 'unknown' };
    };
    const file = [...(bytes?.projectFiles ?? []), ...(bytes?.metadataFiles ?? []), ...(bytes?.unavailable ?? [])].find(file => file.path === path)
      ?? { path, previous: evidence(previous), current: evidence(current) };
    setSelectedFile({ file, previous, current });
  };
  const fileSelection = selectedFile?.previous === previous && selectedFile?.current === current ? selectedFile : null;
  const changed = comparison?.subjects.some(subject => subject.state === 'changed');
  const unavailable = comparison?.subjects.some(subject => subject.state === 'unavailable');
  const controllerChanges = comparison?.subjects.some(subject => subject.typed?.controllerInfo.changes.length);
  return <section aria-label="Preview comparison" style={{ flex: 1, minHeight: 0, overflow: 'auto', padding: 16 }}>
    <h2>Compare preview folders</h2>
    <p>File subjects come from folder bytes in this bench. Applications supply captured Git file records.</p>
    <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
      {(['previous', 'current'] as const).map(side => <fieldset key={side} aria-label={`${names[side]} revision`} style={{ flex: 1, minWidth: 240 }}>
        <legend>{names[side]}</legend>
        <label>{names[side]} preview folder <input type="file" aria-label={`${names[side]} preview folder`} {...{ webkitdirectory: '' }} multiple onChange={event => { void select(side, event); }} /></label>
        {sides[side].name && <p>{sides[side].name}</p>}
        {sides[side].loading ? <p role="status" aria-label={`Loading ${side} revision`}>Loading {side} revision...</p>
          : sides[side].revision && <p>{sides[side].revision.parseResult.success ? 'Ready' : 'Unavailable'}</p>}
        {sides[side].error && <pre role="alert" style={{ whiteSpace: 'pre-wrap' }}>{sides[side].error}</pre>}
        {sides[side].revision && <>
          <button disabled={!onBrowse || !sides[side].revision!.parseResult.success} onClick={() => onBrowse?.(sides[side].revision!, sides[side].name ?? names[side])}>Browse {side} revision</button>
          <details><summary>Readable originals</summary><ul>{sides[side].revision!.entries.filter(entry => entry.state === 'captured').map(entry =>
            <li key={entry.path}><button onClick={() => selectFile(entry.path)}>{entry.path}</button></li>)}</ul></details>
        </>}
      </fieldset>)}
    </div>
    <section aria-label="Supported project summary">
      <h3>Supported project changes</h3>
      {!comparison ? <p>Select both revision folders.</p> : <>
        {unavailable && <p>Some file comparisons are unavailable. Inspect their readable originals.</p>}
        {changed ? <p>Supported project changes are available in the selected file subjects.</p>
          : unavailable ? <p>Supported changes cannot be established for unavailable files.</p>
            : <p>No supported logic changes</p>}
        {controllerChanges && <p>Controller properties changed.</p>}
      </>}
      {comparison && <p>Comparison covers supported fields. It does not establish whole-project equivalence or Studio importability.</p>}
    </section>
    {comparison && <>
      {([
        ['Original project files', comparison.subjects.map(subject => ({ path: subject.file.path, kind: subject.file.status, previous: subject.previous.evidence, current: subject.current.evidence }))],
        ['Packaging metadata', comparison.metadataFiles.map(record => ({ path: record.path, kind: record.status }))],
        ['Unavailable evidence', bytes?.unavailable ?? []],
      ] as const).map(([label, files]) => <section key={label} aria-label={label}>
        <h3>{label}</h3>
        {files.length ? <ul>{files.map(file => <li key={file.path}>
          <button onClick={() => selectFile(file.path)}>{file.path}</button>{'kind' in file && <> — {file.kind}</>}
          {'previous' in file && <span> ({file.previous.state} → {file.current.state})</span>}
        </li>)}</ul> : <p>{label === 'Unavailable evidence' ? 'No unavailable file evidence.' : 'No file changes in this group.'}</p>}
      </section>)}
      <section aria-label="Revision diagnostics"><h3>Revision diagnostics</h3>
        {comparison.diagnostics.length ? <ul>{comparison.diagnostics.map((issue, index) => <li key={index}>
          {names[issue.revision]} · {issue.path || '(revision)'} · {issue.code}: {issue.message}
        </li>)}</ul> : <p>No revision diagnostics.</p>}
      </section>
    </>}
    {fileSelection && <SourceFileComparison file={fileSelection.file} previous={previous} current={current} />}
    {affected.length > 1 && <nav aria-label="Changed routines">{affected.map((item, index) => {
      const selection = item.current ?? item.previous;
      return <button key={index} disabled={!selection} onClick={() => setSelectedRoutine(item)}>{selection ? `${ownerNames[selection.owner.kind]} ${selection.owner.data.name} / ${item.diff.name}` : item.diff.name}</button>;
    })}</nav>}
    {focused && selected && <section aria-label="Focused routine">
      <h3>{ownerNames[selected.owner.kind]} {selected.owner.data.name} / {selected.routine.data.name}</h3>
      <p>Previous instructions are red; current instructions are green. Unchanged rungs retain surrounding context.</p>
      {focusedFiles.length > 0 && <nav aria-label="Focused original files">{focusedFiles.map(file =>
        <button key={file.file.path} onClick={() => selectFile(file.file.path)}>{file.file.path}</button>)}</nav>}
      {focused.diff.bodyComparison === 'unavailable' ? <p>Routine body comparison is unavailable.</p>
        : rows.length ? <div style={{ overflowX: 'auto' }}>{rows.map((model, index) => <InlineDiffRung key={index} model={model}
          instructionContext={current?.parseResult.context ?? previous?.parseResult.context} />)}</div>
          : <p>Ladder visualization is unavailable for this routine.</p>}
    </section>}
  </section>;
}
const ownerNames = { program: 'Program', aoi: 'AOI' };
