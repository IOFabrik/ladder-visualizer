import { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  AttributeTable, ChangeCountBadge, ComparisonPropertyGrid, ComparisonSequence, diffDocuments,
  type ChangeKind, type ComparisonPropertyRow, type DocumentRevision, type DocumentRevisionInput,
} from '../src';
import '../src/styles/index.css';
import taskFixture from '../tests/fixtures/l5x/task-scheduling-v35.L5X?raw';
import parameterFixture from '../tests/fixtures/l5x/program-parameters-v35.L5X?raw';

// Both inputs remain exact strings passed to diffDocuments and shown by Raw.
const parameterProgram = parameterFixture.match(/<Program Name="ProgramParamsV35"[\s\S]*?<\/Program>/)![0];
const previousSource = taskFixture.replace('</Programs>', `${parameterProgram}\n    </Programs>`);
const changedSource = previousSource
  .replace('Rate="100"', 'Rate="050.0" FutureSetting="  keep spaces  "')
  .replace('<ScheduledProgram Name="PeriodicProgramA" /><ScheduledProgram Name="PeriodicProgramB" />',
    '<ScheduledProgram Name="PeriodicProgramB" /><ScheduledProgram Name="PeriodicProgramA" />')
  .replace('Type="EquipmentPhase" Disabled="false" InitialStepIndex="7"',
    'Type="EquipmentPhase" Disabled="true" InitialStepIndex="0"')
  .replace('Constant="false" ExternalAccess="None"', 'Constant="true" ExternalAccess="None"')
  .replace('Index="[0,0]" Value="7"', 'Index="[0,0]" Value="0"');
const withComment = (source: string) => source.replace('</RSLogix5000Content>',
  '<!-- Source review note: fixture revision B. -->\n</RSLogix5000Content>');
const scenarios = {
  typed: 'Task, program, and parameter changes',
  source: 'Source text change only',
  mixed: 'Typed and source text changes',
  identical: 'Identical revisions',
  unavailable: 'Current revision unavailable',
};
type Scenario = keyof typeof scenarios;
type Entry = {
  id: string; title: string; kind: ChangeKind; rows: ComparisonPropertyRow[];
  previousAttributes?: Record<string, string> | null;
  attributes?: Record<string, string> | null;
};

// Typed diff entries have already matched the owners. Locate each side independently;
// XML occurrence paths are never used to match the two revisions.
function attributes(revision: DocumentRevision, owner: unknown, field?: string): Record<string, string> | null | undefined {
  if (!owner) return undefined; // A proven addition/removal from the typed comparison.
  if (revision.state !== 'present') return null;
  const document = revision.parseResult.data;
  const resource = document?.resources.find(resource => resource.data === owner);
  if (!resource) return null;
  const path = field ? document?.mappings.find(mapping => mapping.resourceId === resource.id && mapping.field === field)
    ?.sourcePath.replace(/\/@[^/]+$/, '') : resource.sourcePath;
  return document?.sourceElements?.find(element => element.sourcePath === path)?.attributes ?? null;
}

function taskAttributes(revision: DocumentRevision, task: unknown) {
  if (!task) return undefined;
  const controller = revision.state === 'present'
    ? revision.parseResult.data?.resources.find(resource => resource.kind === 'controller')?.data : undefined;
  if (!controller) return null;
  return attributes(revision, controller, `tasks.${controller?.tasks.findIndex(item => item === task)}.name`);
}

function revisionLabel(revision: DocumentRevision): string {
  if (revision.state === 'absent') return 'Not present';
  if (revision.state === 'unavailable') return `Unavailable. ${revision.reason}`;
  return `Present. Parse status ${revision.parseResult.status ?? 'unknown'}.`;
}

function Preview() {
  const [scenario, setScenario] = useState<Scenario>('mixed');
  const [selectedId, setSelectedId] = useState('');
  const [showRaw, setShowRaw] = useState(false);
  const [dark, setDark] = useState(false);
  const comparison = useMemo(() => {
    const current: DocumentRevisionInput = scenario === 'unavailable'
      ? { state: 'unavailable', reason: 'The fixture simulates a failed file read. Retry loading the revision.' }
      : { state: 'present', source: scenario === 'identical' ? previousSource
        : scenario === 'source' ? withComment(previousSource)
          : scenario === 'typed' ? changedSource : withComment(changedSource) };
    return diffDocuments({ state: 'present', source: previousSource }, current);
  }, [scenario]);
  const groups = useMemo(() => {
    const typed = comparison.typed;
    const { oldRevision, newRevision } = comparison;
    return [
      { title: 'Tasks', entries: (typed?.tasks ?? []).map(task => ({
        id: `task:${task.name}`, title: `Task ${task.name}`, kind: task.kind, rows: task.propertyChanges ?? [],
        previousAttributes: taskAttributes(oldRevision, task.oldTask), attributes: taskAttributes(newRevision, task.newTask),
      })) },
      { title: 'Programs', entries: (typed?.programs ?? []).map(program => ({
        id: `program:${program.name}`, title: `Program ${program.name}`, kind: program.kind, rows: program.propertyChanges ?? [],
        previousAttributes: attributes(oldRevision, program.oldProgram), attributes: attributes(newRevision, program.newProgram),
      })) },
      { title: 'Parameters', entries: (typed?.programs ?? []).flatMap(program => (program.parameterDiffs ?? []).map(parameter => ({
        id: `parameter:${program.name}:${parameter.name}`, title: `${program.name} / ${parameter.name}`,
        kind: parameter.kind, rows: parameter.propertyChanges ?? [],
        previousAttributes: parameter.oldParameter ? attributes(oldRevision, program.oldProgram,
          `parameters.${program.oldProgram?.parameters.indexOf(parameter.oldParameter)}.name`) : undefined,
        attributes: parameter.newParameter ? attributes(newRevision, program.newProgram,
          `parameters.${program.newProgram?.parameters.indexOf(parameter.newParameter)}.name`) : undefined,
      }))) },
    ];
  }, [comparison]);
  const selected: Entry | undefined = groups.flatMap(group => group.entries).find(entry => entry.id === selectedId)
    ?? groups.flatMap(group => group.entries)[0];
  const sequences = selected?.rows.filter(row => ['scheduledProgramNames', 'childProgramNames'].includes(row.property)) ?? [];
  const properties = selected?.rows.filter(row => !sequences.includes(row)) ?? [];

  return <main className={`comparison-preview ladder-visualizer ${dark ? 'ladder-visualizer-dark' : ''}`}>
    <style>{css}</style>
    <header>
      <div><h1>L5X comparison preview</h1><p>Synthetic task, program, and parameter revisions.</p></div>
      <label>Example <select value={scenario} onChange={event => setScenario(event.target.value as Scenario)}>
        {Object.entries(scenarios).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select></label>
      <label><input type="checkbox" checked={dark} onChange={event => setDark(event.target.checked)} /> Dark theme</label>
    </header>
    <section className="comparison-status" aria-label="Comparison status">
      <p>Original source <strong>{comparison.source.status}</strong>. Typed comparison <strong>{comparison.coverage.typed}</strong>.</p>
      <p>Previous version: {revisionLabel(comparison.oldRevision)} Current version: {revisionLabel(comparison.newRevision)}</p>
      <ul>{comparison.coverage.limits.map((limit, index) => <li key={index}>
        {limit.revision && `${limit.revision} version: `}{limit.message}
      </li>)}</ul>
      <button type="button" aria-expanded={showRaw} onClick={() => setShowRaw(value => !value)}>{showRaw ? 'Hide Raw' : 'View Raw'}</button>
    </section>
    {showRaw && <section className="comparison-raw" aria-label="Original source">
      {([['Previous version', comparison.oldRevision], ['Current version', comparison.newRevision]] as const).map(([label, revision]) =>
        <div key={label}><h2>{label}</h2>{revision.state === 'present' ? <pre>{revision.source}</pre> : <p>{revisionLabel(revision)}</p>}</div>)}
    </section>}
    <div className="comparison-workspace">
      <nav aria-label="Changed entries">
        {groups.map(group => <section key={group.title}>
          <h2>{group.title} <ChangeCountBadge count={group.entries.length} label={`changed ${group.title.toLowerCase()}`} /></h2>
          {group.entries.map(entry => <button key={entry.id} type="button" aria-pressed={entry.id === selected?.id}
            onClick={() => setSelectedId(entry.id)}>{entry.title}<small>{entry.kind}</small></button>)}
        </section>)}
      </nav>
      <section className="comparison-inspector" aria-label="Inspector">
        {selected ? <><h2>{selected.title}</h2><p>{selected.kind}</p>
          {properties.length > 0 && <ComparisonPropertyGrid rows={properties} />}
          {sequences.map(row => <section key={row.property}><h3>{row.property === 'scheduledProgramNames' ? 'Scheduled programs' : 'Child programs'}</h3>
            <ComparisonSequence label={row.property} oldItems={row.oldValue as string[] | undefined}
              newItems={row.newValue as string[] | undefined} renderItem={item => item} />
          </section>)}
          {selected.attributes !== null && selected.previousAttributes !== null && <section style={{ height: 320, marginTop: 20 }}>
            <h3>Exported attributes</h3>
            <AttributeTable key={selected.id} compare attributes={selected.attributes} previousAttributes={selected.previousAttributes}
              label="Exported attribute comparison" />
          </section>}
          {!selected.rows.length && <p>Select a changed parameter to inspect its fields.</p>}
        </> : <p>{comparison.typed ? 'No typed changes detected in the supported fields. Inspect Raw for original source differences.'
          : 'Typed comparison is unavailable. Review the revision status and original source.'}</p>}
      </section>
    </div>
  </main>;
}

const css = `
body { margin: 0; }
.comparison-preview { min-height: 100vh; box-sizing: border-box; padding: 20px; }
.comparison-preview h1 { margin: 0; font-size: 22px; }
.comparison-preview h2 { margin: 0 0 12px; font-size: 15px; }
.comparison-preview h3 { font-size: 13px; }
.comparison-preview p, .comparison-preview li { line-height: 1.5; }
.comparison-preview header { display: flex; gap: 20px; align-items: center; flex-wrap: wrap; margin-bottom: 20px; }
.comparison-preview header > div { margin-right: auto; }
.comparison-preview button, .comparison-preview select { font: inherit; color: inherit; background: var(--lv-bg-primary); border: 1px solid var(--lv-border-default); padding: 7px 10px; }
.comparison-preview button { cursor: pointer; }
.comparison-preview button:focus-visible, .comparison-preview select:focus-visible { outline: 2px solid var(--ladder-power-rail-color); outline-offset: 2px; }
.comparison-status { border: 1px solid var(--lv-border-default); padding: 14px; margin-bottom: 16px; }
.comparison-status p { margin: 0 0 8px; }
.comparison-status ul { padding-left: 20px; font-size: 12px; }
.comparison-workspace { display: grid; grid-template-columns: minmax(220px, 28%) minmax(0, 1fr); border: 1px solid var(--lv-border-default); }
.comparison-workspace nav { padding: 14px; border-right: 1px solid var(--lv-border-default); }
.comparison-workspace nav section + section { margin-top: 24px; }
.comparison-workspace nav h2 { display: flex; gap: 10px; align-items: center; }
.comparison-workspace nav button { display: flex; align-items: center; gap: 8px; width: 100%; text-align: left; margin: 4px 0; overflow-wrap: anywhere; }
.comparison-workspace nav button[aria-pressed=true] { background: var(--navigator-item-selected-bg); border-color: var(--navigator-item-selected-border); }
.comparison-workspace small { margin-left: auto; color: var(--lv-text-secondary); }
.comparison-inspector { min-width: 0; padding: 16px; }
.comparison-raw { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 16px; margin-bottom: 16px; }
.comparison-raw pre { max-height: 320px; overflow: auto; padding: 12px; border: 1px solid var(--lv-border-default); font-size: 11px; }
@media (max-width: 720px) { .comparison-workspace, .comparison-raw { grid-template-columns: minmax(0, 1fr); } .comparison-workspace nav { border-right: 0; border-bottom: 1px solid var(--lv-border-default); } }
`;

createRoot(document.getElementById('root')!).render(<Preview />);
