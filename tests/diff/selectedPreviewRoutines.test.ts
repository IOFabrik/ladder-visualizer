import { describe, expect, it } from 'vitest';
import {
  compareExplodedPreviewRoutines,
  createInstructionRegistry,
  indexExplodedPreview,
  loadExplodedPreviewRoutine,
  type ExplodedPreviewRoutineResult,
  type NormalizedFBDBody,
  type NormalizedRoutine,
  type PreviewDiagnostic,
} from '../../src';

const rung = (raw: string, comment?: string) => ({ number: 0, raw, comment, elements: [], instructions: [] });
const rll = (raw: string, description?: string): NormalizedRoutine => ({ name: 'Logic', type: 'RLL', rungs: [rung(raw)], description });
const loaded = (routine: NormalizedRoutine | undefined, diagnostics: readonly PreviewDiagnostic[] = []) => ({
  kind: 'loaded' as const,
  result: { routine, sourcePath: 'RSLogix5000Content/Programs/P/Routines/Logic.xml', diagnostics, references: [] } satisfies ExplodedPreviewRoutineResult,
});
const absent = { kind: 'absent' as const };
const unavailable = { kind: 'unavailable' as const };
const fbd = (operand: string): NormalizedFBDBody => ({
  sheetSize: { value: 'A4', source: 'declared' }, orientation: { value: 'Landscape', source: 'declared' }, diagnostics: [],
  sheets: [{ number: { value: '1', source: 'declared' }, name: { value: 'Sheet', source: 'declared' }, descriptions: [],
    elements: [{ kind: 'reference', id: '1', position: { x: '10', y: '20' }, referenceType: 'input', operand, ports: ['value'] }],
    connections: [], attachments: [] }],
});

describe('selected preview routine comparison', () => {
  it('compares exactly one modified rung with the existing routine engine', () => {
    const previous = loaded(rll('XIC(Start)OTE(Run);'));
    const current = loaded(rll('XIC(Ready)OTE(Run);'));
    const result = compareExplodedPreviewRoutines(previous, current);
    expect(result.available).toBe(true);
    expect(result.routineDiffs).toHaveLength(1);
    expect(result.routineDiffs[0]).toMatchObject({ name: 'Logic', kind: 'modified', summary: { rungsAdded: 0, rungsRemoved: 0, rungsModified: 1 } });
    expect(result.routineDiffs[0].rungDiffs).toHaveLength(1);
    expect(result.routineDiffs[0].oldRoutine).toBe(previous.result.routine);
    expect(result.routineDiffs[0].newRoutine).toBe(current.result.routine);
    expect(result.coverage).toEqual({ previous: 'available', current: 'available' });
  });

  it('distinguishes a usable selected zero-change result from unavailable content', () => {
    const result = compareExplodedPreviewRoutines(loaded(rll('XIC(Start);')), loaded(rll('XIC(Start);')));
    expect(result.available).toBe(true);
    expect(result.routineDiffs).toEqual([]);
    expect(result.diagnostics).toEqual([]);
    const missing = compareExplodedPreviewRoutines(loaded(undefined), loaded(rll('XIC(Start);')));
    expect(missing.available).toBe(false);
    expect(missing.routineDiffs).toEqual([]);
    expect(missing.coverage).toEqual({ previous: 'unavailable', current: 'available' });
  });

  it('compares existing ST text and routine descriptions without reconstructing controllers', () => {
    const previous = loaded({ name: 'Logic', type: 'ST', rungs: [], description: 'Before', stContent: [{ number: 0, text: 'Count := 1;' }] });
    const current = loaded({ name: 'Logic', type: 'ST', rungs: [], description: 'After', stContent: [{ number: 0, text: 'Count := 2;' }] });
    const result = compareExplodedPreviewRoutines(previous, current);
    expect(result.available).toBe(true);
    expect(result.routineDiffs[0]).toMatchObject({ kind: 'modified', stDiff: { oldText: 'Count := 1;', newText: 'Count := 2;' },
      propertyChanges: [{ property: 'description', oldValue: 'Before', newValue: 'After' }] });
  });

  it('retains the existing FBD comparison and complete normalized side bodies', () => {
    const previous = loaded({ name: 'Logic', type: 'FBD', rungs: [], fbd: fbd('Before') });
    const current = loaded({ name: 'Logic', type: 'FBD', rungs: [], fbd: fbd('After') });
    const result = compareExplodedPreviewRoutines(previous, current);
    expect(result.available).toBe(true);
    expect(result.routineDiffs[0].fbdDiff).toMatchObject({ hasChanges: true, complete: true });
    expect(result.routineDiffs[0].fbdDiff?.oldBody).toBe(previous.result.routine?.fbd);
    expect(result.routineDiffs[0].fbdDiff?.newBody).toBe(current.result.routine?.fbd);
  });

  it('retains rung comments and routine descriptions in supported changes', () => {
    const previous = loaded({ ...rll('XIC(Start);', 'old description'), rungs: [rung('XIC(Start);', 'old comment')] });
    const current = loaded({ ...rll('XIC(Start);', 'new description'), rungs: [rung('XIC(Start);', 'new comment')] });
    const result = compareExplodedPreviewRoutines(previous, current);
    expect(result.routineDiffs[0].propertyChanges).toContainEqual({ property: 'description', oldValue: 'old description', newValue: 'new description' });
    expect(result.routineDiffs[0].rungDiffs?.[0].propertyChanges).toContainEqual({ property: 'comment', oldValue: 'old comment', newValue: 'new comment' });
  });

  it.each([['previous', unavailable, loaded(rll('XIC(Start);'))], ['current', loaded(rll('XIC(Start);')), unavailable]] as const)(
    'keeps an explicitly unavailable %s side out of typed additions and deletions', (_name, previous, current) => {
      const result = compareExplodedPreviewRoutines(previous, current);
      expect(result.available).toBe(false);
      expect(result.routineDiffs).toEqual([]);
    },
  );

  it('allows selected additions and removals only through explicit absent sides', () => {
    const present = loaded(rll('XIC(Start);'));
    const added = compareExplodedPreviewRoutines(absent, present);
    expect(added.available).toBe(true);
    expect(added.coverage).toEqual({ previous: 'absent', current: 'available' });
    expect(added.routineDiffs).toMatchObject([{ name: 'Logic', kind: 'added', summary: { rungsAdded: 1, rungsRemoved: 0, rungsModified: 0 } }]);
    const removed = compareExplodedPreviewRoutines(present, absent);
    expect(removed.routineDiffs).toMatchObject([{ name: 'Logic', kind: 'removed', summary: { rungsAdded: 0, rungsRemoved: 1, rungsModified: 0 } }]);
    expect(compareExplodedPreviewRoutines(absent, absent).available).toBe(false);
    expect(compareExplodedPreviewRoutines(absent, unavailable).available).toBe(false);
  });

  it.each([
    { name: 'Logic', type: 'SFC' as const, rungs: [] },
    { name: 'Logic', type: 'Encrypted' as const, rungs: [] },
    { name: 'Logic', type: 'ST' as const, rungs: [] },
    { name: 'Logic', type: 'FBD' as const, rungs: [] },
  ])('does not replace unavailable $type bodies with empty content', routine => {
    const result = compareExplodedPreviewRoutines(loaded(routine), loaded(rll('XIC(Start);')));
    expect(result.available).toBe(false);
    expect(result.coverage.previous).toBe('unavailable');
    expect(result.routineDiffs).toEqual([]);
  });

  it('accepts usable partial parses and retains each side context and coverage independently', () => {
    const oldContext = { instructionRegistry: createInstructionRegistry({ softwareRevision: '33.00', processorType: '1756-L73' }) };
    const newContext = { instructionRegistry: createInstructionRegistry({ softwareRevision: '35.00', processorType: '1756-L83E' }) };
    const oldNotice = { code: 'UNRESOLVED_PREVIEW_REFERENCE', path: 'before.xml', message: 'Before reference is unavailable.' };
    const newNotice = { code: 'UNRESOLVED_PREVIEW_REFERENCE', path: 'after.xml', message: 'After reference is unavailable.' };
    const previous = { kind: 'loaded' as const, result: { ...loaded(rll('XIC(Start);'), [oldNotice]).result, instructionContext: oldContext } };
    const current = { kind: 'loaded' as const, result: { ...loaded(rll('XIC(Ready);'), [newNotice]).result, instructionContext: newContext } };
    const result = compareExplodedPreviewRoutines(previous, current);
    expect(result.available).toBe(true);
    expect(result.previous).toBe(previous);
    expect(result.current).toBe(current);
    expect(result.previous.kind === 'loaded' && result.previous.result.instructionContext).toBe(oldContext);
    expect(result.current.kind === 'loaded' && result.current.result.instructionContext).toBe(newContext);
    expect(result.diagnostics).toEqual([oldNotice, newNotice]);
  });

  it('uses existing name matching and does not infer a routine rename', () => {
    const result = compareExplodedPreviewRoutines(loaded({ ...rll('XIC(Start);'), name: 'OldName' }), loaded({ ...rll('XIC(Start);'), name: 'NewName' }));
    expect(result.routineDiffs.map(diff => [diff.name, diff.kind])).toEqual([['NewName', 'added'], ['OldName', 'removed']]);
  });

  it('compares public selected loads without reading another routine or unrelated value bodies', async () => {
    const root = 'RSLogix5000Content';
    const selected = `${root}/Programs/P/Routines/Logic.xml`;
    const other = `${root}/Programs/P/Routines/Other.xml`;
    const unrelated = `${root}/Tags/Unrelated.xml`;
    const makeSource = (contact: string) => {
      const files = new Map(Object.entries({
        [`${root}/export-options.yaml`]: 'schema_version: 2\nserialization_format: Xml\nxml_attribute_per_line: false\nomit_export_date: true\nunsafe_skip_dependency_check: false\n',
        [`${root}/RSLogix5000Content.xml`]: '<RSLogix5000Content SoftwareRevision="34.01"><Controller Name="Test" ProcessorType="1756-L73"><Programs/><Tags/></Controller></RSLogix5000Content>',
        [`${root}/Programs/P/P.xml`]: '<Program Name="P"><Routines/></Program>',
        [selected]: `<Routine Name="Logic" Type="RLL">\r\n<RLLContent><Rung Type="N"><Text><![CDATA[XIC(${contact});]]></Text></Rung></RLLContent></Routine>\r\n`,
        [other]: '<Routine Name="Other" Type="ST"><STContent/></Routine>',
        [`${root}/Tags/Start.xml`]: '<Tag Name="Start" DataType="BOOL"/>',
        [`${root}/Tags/Ready.xml`]: '<Tag Name="Ready" DataType="BOOL"/>',
        [unrelated]: `<Tag Name="Unrelated" DataType="DINT"><Data>${'unrelated-value'.repeat(10000)}</Data></Tag>`,
      }));
      const reads: string[] = [];
      const source = {
        entries: [...files].map(([path, text]) => ({ path, sizeBytes: new TextEncoder().encode(text).length })),
        async readXmlHeader(path: string) { return new TextEncoder().encode(files.get(path)!.match(/^<[^>]+>/)![0]); },
        async readBytes(path: string, range: { offset: number; length: number }) {
          reads.push(path);
          if (path === unrelated || path === other) throw new Error('Unselected body was requested.');
          return new TextEncoder().encode(files.get(path)!).slice(range.offset, range.offset + range.length);
        },
      };
      return { source, reads };
    };
    const previous = makeSource('Start');
    const current = makeSource('Ready');
    const oldIndex = await indexExplodedPreview(previous.source);
    const newIndex = await indexExplodedPreview(current.source);
    previous.reads.length = current.reads.length = 0;
    const oldRoutine = await loadExplodedPreviewRoutine(previous.source, oldIndex, selected);
    const newRoutine = await loadExplodedPreviewRoutine(current.source, newIndex, selected);
    const compared = compareExplodedPreviewRoutines({ kind: 'loaded', result: oldRoutine }, { kind: 'loaded', result: newRoutine });
    expect(compared.available).toBe(true);
    expect(compared.routineDiffs[0].summary).toEqual({ rungsAdded: 0, rungsRemoved: 0, rungsModified: 1 });
    expect(previous.reads).toEqual([selected]);
    expect(current.reads).toEqual([selected]);
    expect(oldIndex.programs[0].routines).toHaveLength(2);
    expect(newIndex.programs[0].routines).toHaveLength(2);
  });
});
