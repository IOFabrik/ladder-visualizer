import { useEffect, useMemo, useRef, useState } from 'react';
import { buildInlineDiffModel, compareExplodedPreviews, diffPreviewFiles, InlineDiffRung, openExplodedPreview, StructuredTextComparison } from '../src';
import type { AffectedPreviewRoutine, ExplodedPreviewRevision, PreviewFileEvidence, PreviewFilePair, RoutineEditComparison } from '../src';
import { previewFolderSource } from './preview-folder';
import { SourceFileComparison } from './SourceFileComparison';
import { focusedPreviewFiles, folderPreviewFileChanges } from './preview-files';

type Side = 'previous' | 'current';
type Job = { generation: number; abort?: AbortController };
interface Selection { name?: string; revision?: ExplodedPreviewRevision; loading: boolean; error?: string }
const names = { previous: 'Previous', current: 'Current' };
const fileButtonStyle = { maxWidth: '100%', overflowWrap: 'anywhere', textAlign: 'left' } as const;

/** Pair inputs have independent jobs; leaving this panel invalidates both. */
export function PreviewComparisonPanel({ onBrowse }: { onBrowse?: (revision: ExplodedPreviewRevision, name: string) => void }) {
  const [sides, setSides] = useState<Record<Side, Selection>>({ previous: { loading: false }, current: { loading: false } });
  const jobs = useRef<Record<Side, Job>>({ previous: { generation: 0 }, current: { generation: 0 } });
  const [selectedRoutine, setSelectedRoutine] = useState<AffectedPreviewRoutine | null>(null);
  const [selectedEdit, setSelectedEdit] = useState<{ routine: AffectedPreviewRoutine; edit: RoutineEditComparison } | null>(null);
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
    setSelectedEdit(null);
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
  const edits = focused?.diff.editComparisons;
  const edit = selectedEdit?.routine === focused && edits?.includes(selectedEdit.edit) ? selectedEdit.edit
    : edits?.find(item => item.state === 'changed' && item.diff && item.diff.bodyComparison !== 'unavailable')
      ?? edits?.find(item => item.state !== 'unavailable') ?? edits?.[0];
  const bodyDiff = edits ? edit?.diff : focused?.diff;
  const oldBody = edits ? edit?.previous : bodyDiff?.oldRoutine;
  const newBody = edits ? edit?.current : bodyDiff?.newRoutine;
  const bodyType = bodyDiff?.routineType ?? newBody?.type ?? oldBody?.type ?? focused?.diff.routineType;
  const bodyUnavailable = focused?.diff.bodyComparison === 'unavailable' || bodyDiff?.bodyComparison === 'unavailable'
    || !!edits && (!edit || edit.state === 'unavailable' || !oldBody && !newBody || edit.state === 'changed' && !bodyDiff);
  const rows = useMemo(() => {
    if (!focused || bodyUnavailable || bodyType !== 'RLL') return [];
    // Once edit bodies are present, only that body's diff and retained rungs
    // are valid. The full routine arrays combine different source bodies.
    const alignment = bodyDiff?.rungAlignment ?? (bodyDiff?.kind === 'added' ? newBody?.rungs.map(newRung => ({ oldRung: undefined, newRung }))
      : bodyDiff?.kind === 'removed' ? oldBody?.rungs.map(oldRung => ({ oldRung, newRung: undefined }))
        : edit?.state === 'unchanged' ? oldBody?.rungs.map((oldRung, index) => ({ oldRung, newRung: newBody?.rungs[index] })) : undefined) ?? [];
    return alignment.map(pair => buildInlineDiffModel(pair));
  }, [focused, bodyUnavailable, bodyType, bodyDiff, oldBody, newBody, edit]);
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
  return <section aria-label="Preview comparison" style={{ flex: 1, minHeight: 0, minWidth: 0, overflow: 'auto', overflowWrap: 'anywhere', padding: 16 }}>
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
            <li key={entry.path}><button style={fileButtonStyle} onClick={() => selectFile(entry.path)}>{entry.path}</button></li>)}</ul></details>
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
          <button style={fileButtonStyle} onClick={() => selectFile(file.path)}>{file.path}</button>{'kind' in file && <> — {file.kind}</>}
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
        <button key={file.file.path} style={fileButtonStyle} onClick={() => selectFile(file.file.path)}>{file.file.path}</button>)}</nav>}
      {edits && edits.length > 0 && <label>Edit body{' '}
        <select aria-label="Edit body" value={edits.indexOf(edit!)} onChange={event => setSelectedEdit({ routine: focused, edit: edits[Number(event.currentTarget.value)] })}>
          {edits.map((item, index) => <option key={index} value={index}>{editLabel(item)} — {item.state}</option>)}
        </select>
      </label>}
      {bodyUnavailable ? <p>Routine body comparison is unavailable. Inspect the original files.</p>
        : bodyType === 'ST' ? <StructuredTextComparison previous={oldBody?.stContent} current={newBody?.stContent} />
          : rows.length ? <div style={{ overflowX: 'auto' }}>{rows.map((model, index) => <InlineDiffRung key={index} model={model}
            instructionContext={newBody ? current?.parseResult.context : previous?.parseResult.context} />)}</div>
            : bodyType === 'RLL' && (oldBody || newBody) ? <p>{edits ? 'This edit body has no ladder rungs.' : 'This routine has no ladder rungs.'}</p>
              : <p>Ladder visualization is unavailable for this routine.</p>}

    </section>}
  </section>;
}
const ownerNames = { program: 'Program', aoi: 'AOI' };

function editLabel(edit: RoutineEditComparison) {
  if (edit.onlineEditType === undefined) return 'Unmarked';
  if (edit.onlineEditType === '') return 'Empty label';
  // Keep named labels distinct even if a vendor uses one of our absence labels.
  return ['Unmarked', 'Empty label'].includes(edit.onlineEditType) ? JSON.stringify(edit.onlineEditType) : edit.onlineEditType;
}
