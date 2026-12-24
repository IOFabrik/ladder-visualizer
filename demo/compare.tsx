import {
  buildInlineDiffModel, ComparisonPropertyGrid, diffDocuments, InlineDiffRung, prepareBoundedPreviewComparison, StructuredTextComparison,
} from '../src';
import type { ChangeKind, InstructionContext, PropertyChange, RoutineDiff } from '../src';
import { RoutineView } from './browse';
import type { Item } from './ItemView';
import { changedFiles, type FileProject, type FolderProject, type Project } from './project';

interface Change { name: string; kind: ChangeKind; propertyChanges?: readonly PropertyChange[] }

export async function comparisonItems(previous: Project, current: Project, signal: AbortSignal): Promise<Item[]> {
  if (previous.kind === 'file' && current.kind === 'file') return fileChanges(previous, current);
  if (previous.kind === 'folder' && current.kind === 'folder') return folderChanges(previous, current, signal);
  throw new Error('Choose two files or two preview folders.');
}

function fileChanges(previous: FileProject, current: FileProject): Item[] {
  const { typed, coverage } = diffDocuments({ state: 'present', source: previous.text }, { state: 'present', source: current.text });
  if (!typed) throw new Error(coverage.limits.map(limit => limit.message).join('\n'));
  const items = (group: string, owner: string, changes: readonly Change[] = []) => changes.map((change, position): Item => ({
    id: `${group}/${owner}${change.name}/${position}`, group, name: `${owner}${change.name}`, load: async () => <ChangeView {...change} />,
  }));
  const routines = (owner: string, changes: readonly RoutineDiff[] = []) => changes.map((routine, position): Item => ({
    id: `Routines/${owner}${routine.name}/${position}`, group: 'Routines', name: `${owner}${routine.name}`,
    load: async () => <ChangeView {...routine} routine={routine} instructionContext={current.instructionContext} />,
  }));
  const header = (change: Change) => change.kind !== 'modified' || change.propertyChanges?.length ? [change] : [];
  return [
    ...items('Controller', '', header({ name: current.name, kind: 'modified', propertyChanges: typed.controllerInfo.changes })),
    ...items('Tasks', '', typed.tasks),
    ...typed.programs.flatMap(program => [
      ...routines(`${program.name} / `, program.routineDiffs),
      ...items('Programs', '', header(program)),
      ...items('Tags', `${program.name} / `, [...program.tagDiffs, ...program.localTagDiffs ?? [], ...program.parameterDiffs ?? []]),
    ]),
    ...typed.aois.flatMap(aoi => [
      ...routines(`${aoi.name} / `, aoi.routineDiffs),
      ...items('Add-On Instructions', '', header(aoi)),
      ...items('Tags', `${aoi.name} / `, [...aoi.parameterDiffs ?? [], ...aoi.localTagDiffs ?? []]),
    ]),
    ...items('Tags', '', typed.tags),
    ...typed.dataTypes.flatMap(type => [
      ...items('Data types', '', header(type)), ...items('Data types', `${type.name}.`, type.memberDiffs),
    ]),
    ...items('Modules', '', typed.modules),
  ];
}

async function folderChanges(previous: FolderProject, current: FolderProject, signal: AbortSignal): Promise<Item[]> {
  const comparison = await prepareBoundedPreviewComparison({
    identity: `${previous.name}:${current.name}`, files: changedFiles(previous, current), signal,
    previous: { state: 'present', source: previous.source }, current: { state: 'present', source: current.source },
  });
  signal.addEventListener('abort', () => comparison.dispose(), { once: true });
  return comparison.subjects.map(subject => ({
    id: subject.id, group: subject.state, name: subject.file.path, load: async selected => {
      const detail = await comparison.resolve(subject.id, selected);
      return <>
        {detail.entries.map((entry, position) => {
          const value = entry.current ?? entry.previous;
          return <ChangeView key={position} name={value?.item.name ?? subject.file.path} kind={entry.changeKind ?? 'modified'}
            propertyChanges={entry.changes} routine={entry.routineDiff} instructionContext={value?.routine?.instructionContext} />;
        })}
        {detail.diagnostics.map((issue, position) => <p key={position}>{issue.path}: {issue.message}</p>)}
      </>;
    },
  }));
}

function ChangeView({ name, kind, propertyChanges = [], routine, instructionContext }: Change & {
  routine?: RoutineDiff; instructionContext?: InstructionContext;
}) {
  // Separate online edits have one comparison each. Other routines have a single body.
  const bodies = routine?.editComparisons
    ?? (routine ? [{ previous: routine.oldRoutine, current: routine.newRoutine, diff: routine, onlineEditType: undefined }] : []);
  return <section className="demo-change" aria-label={name}>
    <h2>{name}: {kind}</h2>
    {propertyChanges.length > 0 && <ComparisonPropertyGrid rows={propertyChanges} />}
    {bodies.map((body, position) => {
      const type = (body.current ?? body.previous)?.type;
      const rungs = body.diff?.rungAlignment
        ?? body.current?.rungs.map(newRung => ({ newRung })) ?? body.previous?.rungs.map(oldRung => ({ oldRung })) ?? [];
      return <div key={position}>
        {body.onlineEditType && <h3>{body.onlineEditType}</h3>}
        {type === 'RLL' ? rungs.map((pair, rung) =>
          <InlineDiffRung key={rung} model={buildInlineDiffModel(pair)} instructionContext={instructionContext} />)
          : type === 'ST' ? <StructuredTextComparison previous={body.previous?.stContent} current={body.current?.stContent} />
            : <div className="demo-sides">{[body.previous, body.current].map((side, revision) =>
              <div key={revision}>{side && <RoutineView routine={side} instructionContext={instructionContext} />}</div>)}</div>}
      </div>;
    })}
  </section>;
}
