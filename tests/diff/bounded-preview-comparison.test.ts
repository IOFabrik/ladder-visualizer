import { describe, expect, it, vi } from 'vitest';
import * as api from '../../src/diff';
import type { VerifiedExplodedPreviewSource } from '../../src/parsers/exploded-preview/index-exploded-preview';
import { PreviewOperation } from '../../src/parsers/exploded-preview/operation';

// Comparison orchestration reuses existing XML normalization. These controlled
// split-preview fixtures exercise its public contract, not new L5X syntax.
const root = 'RSLogix5000Content';
const timerPath = `${root}/Tags/TIMER_Heartbeat.xml`;
const aoiPath = `${root}/AddOnInstructionDefinitions/A/A.xml`;
const programPath = `${root}/Programs/P/P.xml`;
const routinePath = `${root}/Programs/P/Routines/Logic.xml`;
const stPath = routinePath.replace(/xml$/, 'st');
const encode = (text: string) => new TextEncoder().encode(text);
const timer = (pre: number) => `<Tag Name="TIMER_Heartbeat" TagType="Base" DataType="TIMER"><Data Format="Decorated"><Structure DataType="TIMER"><DataValueMember Name="PRE" DataType="DINT" Radix="Decimal" Value="${pre}"/><DataValueMember Name="ACC" DataType="DINT" Radix="Decimal" Value="0"/></Structure></Data></Tag>`;

function source(extra: Record<string, string> = {}, version = '34.01') {
  const files: Record<string, string> = {
    [`${root}/export-options.yaml`]: 'schema_version: 2\nserialization_format: Xml\nxml_attribute_per_line: false\nomit_export_date: true\nunsafe_skip_dependency_check: false\n',
    [`${root}/${root}.xml`]: `<RSLogix5000Content SoftwareRevision="${version}"><Controller Name="C" ProcessorType="1756-L73"><Tags/><Programs/><AddOnInstructionDefinitions/><DataTypes/><Modules/><Tasks/></Controller></RSLogix5000Content>`,
    [timerPath]: timer(500), ...extra,
  };
  const reads: string[] = [];
  const headers: string[] = [];
  const bytes = new Map(Object.entries(files).map(([path, text]) => [path, encode(text)]));
  const heavy = new Set<string>();
  const input: VerifiedExplodedPreviewSource = {
    entries: [...bytes].map(([path, value]) => ({ path, sizeBytes: value.length })),
    async readBytes(path, range) {
      reads.push(path);
      if (heavy.has(path)) throw new Error('An unrelated heavy value body was requested');
      const value = bytes.get(path);
      if (!value || range.offset + range.length > value.length) throw new Error('Unavailable bytes');
      return value.slice(range.offset, range.offset + range.length);
    },
    async readXmlHeader(path) {
      headers.push(path);
      return encode(files[path].match(/^<[^>]+>/)![0]);
    },
    async readXmlMetadata(path) {
      return encode(files[path].replace(/<(Data|DefaultData|ForceData|Description|Comments|Routines)\b[\s\S]*?<\/\1>/g, ''));
    },
    async readXmlProperties(path, kind) {
      const xml = files[path];
      if (kind === 'controller') return encode(xml.replace(/<(Tags|Programs|AddOnInstructionDefinitions|DataTypes|Modules|Tasks)\b[^>]*(?:\/>|>[\s\S]*?<\/\1>)/g, ''));
      return encode(xml.replace(/<(Tags|Parameters|LocalTags|Routines)\b[^>]*(?:\/>|>[\s\S]*?<\/\1>)/g, ''));
    },
    async readXmlDeclaration(path, kind, name) {
      const tag = kind === 'tag' ? 'Tag' : kind === 'parameter' ? 'Parameter' : 'LocalTag';
      const collection = kind === 'tag' ? 'Tags' : kind === 'parameter' ? 'Parameters' : 'LocalTags';
      const xml = files[path], opening = xml.match(/^<[^>]+>/)![0], owner = opening.match(/^<([^\s>]+)/)![1];
      const starts = [...xml.matchAll(new RegExp(`<${tag}\\b[^>]*>`, 'g'))];
      // The Go projection bridge requires one case-insensitive declaration match.
      const matching = starts.filter(match => /\bName="([^"]*)"/.exec(match[0])?.[1].toUpperCase() === name.toUpperCase());
      if (matching.length !== 1) throw new Error('Declaration name is unavailable or ambiguous');
      const selected = matching[0];
      const body = selected[0].endsWith('/>') ? selected[0] : xml.slice(selected.index!, xml.indexOf(`</${tag}>`, selected.index) + tag.length + 3);
      return encode(`${opening}<${collection}>${body}</${collection}></${owner}>`);
    },
  };
  return { input, files, reads, headers, heavy };
}

const present = (input: VerifiedExplodedPreviewSource) => ({ state: 'present' as const, source: input });
const file = (path = timerPath, status: 'added' | 'removed' | 'modified' | 'renamed' = 'modified', oldPath?: string) => ({ path, status, ...(oldPath ? { oldPath } : {}) });
const prepare = (previous: ReturnType<typeof present> | { state: 'absent' } | { state: 'unavailable'; diagnostics: [] }, current: ReturnType<typeof present>, files = [file()]) =>
  api.prepareBoundedPreviewComparison({ identity: 'captured-pair', previous, current, files });

describe('bounded immutable preview comparison', () => {
  it('does work in proportion to the number of added files', async () => {
    const work = async (count: number) => {
      const tags = Object.fromEntries(Array.from({ length: count }, (_, index) =>
        [`${root}/Tags/Tag_${index}.xml`, `<Tag Name="Tag_${index}" DataType="DINT"/>`]));
      // Each check of a file path, element or loaded item passes through this method.
      const check = vi.spyOn(PreviewOperation.prototype, 'check');
      try {
        const review = await prepare(present(source().input), present(source(tags).input), Object.keys(tags).map(path => file(path, 'added')));
        expect(review.subjects.map(subject => subject.state)).toEqual(Array.from({ length: count }, () => 'changed'));
        review.dispose();
        return check.mock.calls.length;
      } finally { check.mockRestore(); }
    };
    expect(await work(200) / await work(50)).toBeLessThan(6);
  });

  it('gives the browser turns while it prepares many files, and stops when the reader cancels', async () => {
    const tags = Object.fromEntries(Array.from({ length: 40 }, (_, index) =>
      [`${root}/Tags/Tag_${index}.xml`, `<Tag Name="Tag_${index}" DataType="DINT"/>`]));
    const files = Object.keys(tags).map(path => file(path, 'added'));
    // Every look at the clock is 5 ms later, so the work seems slow.
    let now = 0;
    const clock = vi.spyOn(performance, 'now').mockImplementation(() => now += 5);
    let turns = 0, watching = true;
    const watch = () => { turns += 1; if (watching) setImmediate(watch); };
    try {
      setImmediate(watch);
      (await prepare(present(source().input), present(source(tags).input), files)).dispose();
      watching = false;
      expect(turns).toBeGreaterThan(5);

      const reader = new AbortController();
      setImmediate(() => reader.abort());
      await expect(api.prepareBoundedPreviewComparison({ identity: 'cancelled', previous: present(source().input),
        current: present(source(tags).input), files, signal: reader.signal })).rejects.toMatchObject({ name: 'AbortError' });
    } finally { watching = false; clock.mockRestore(); }
  });

  it('compares renamed verified controller roots as one modification with the L5X name field', async () => {
    const path = `${root}/${root}.xml`;
    const original = source().files[path];
    const controller = (name: string) => original.replace('Name="C"', `Name="${name}"`)
      .replace('<RSLogix5000Content ', `<RSLogix5000Content TargetType="Controller" TargetName="${name}" `);
    const previousXml = controller('Previous_Controller');
    const currentXml = controller('Current_Controller');
    const previous = source({ [path]: previousXml }), next = source({ [path]: currentXml });
    const review = await prepare(present(previous.input), present(next.input), [file(path)]);
    try {
      expect(review.subjects).toHaveLength(1);
      expect(review.subjects[0].state).toBe('changed');
      const detail = await review.resolve(review.subjects[0].id);
      expect(detail.entries).toHaveLength(1);
      const entry = detail.entries[0];
      expect(entry.changeKind).toBe('modified');
      expect(entry.previous?.item).toMatchObject({ kind: 'controller', name: 'Previous_Controller', path });
      expect(entry.current?.item).toMatchObject({ kind: 'controller', name: 'Current_Controller', path });
      const l5x = api.diffDocuments({ state: 'present', source: previousXml }, { state: 'present', source: currentXml });
      expect(entry.changes).toEqual(l5x.typed?.controllerInfo.changes);
      expect(entry.changes).toEqual([{ property: 'name', oldValue: 'Previous_Controller', newValue: 'Current_Controller' }]);
      expect(entry.previous?.properties?.model?.value).toMatchObject({ vendorMetadata: { controllerName: 'Previous_Controller' } });
      expect(entry.current?.properties?.model?.value).toMatchObject({ vendorMetadata: { controllerName: 'Current_Controller' } });
      for (const side of ['previous', 'current'] as const) {
        const item = review[side].items.find(item => item.kind === 'controller')!;
        expect((await review.resolve(item.id)).entries).toHaveLength(1);
        expect((await review.resolve(item.id)).entries[0].changeKind).toBe('modified');
      }
    } finally { review.dispose(); }
  });

  it.each([
    { kind: 'modules', path: `${root}/Modules/Rack.xml`, fields: ['catalogNumber', 'slot', 'ports'],
      xml: (edited: boolean) => `<Module Name="Rack" CatalogNumber="${edited ? '1756-OB16' : '1756-IB16'}" ParentModule="Local" ParentModPortId="1"><Ports><Port Id="1" Type="ICP" Address="${edited ? 3 : 2}" Upstream="true"/></Ports></Module>` },
    { kind: 'aois', path: aoiPath, fields: ['editedDate', 'editedBy'],
      xml: (edited: boolean) => `<AddOnInstructionDefinition Name="A" Revision="1.0" EditedDate="2024-01-0${edited ? 2 : 1}T00:00:00.000Z" EditedBy="${edited ? 'Second' : 'First'}"/>` },
  ] as const)('reports exactly the exported fields of $kind that changed, as an L5X comparison does', async ({ kind, path, fields, xml }) => {
    const collection = kind === 'aois' ? 'AddOnInstructionDefinitions' : 'Modules';
    const l5x = (edited: boolean) => ({ state: 'present' as const,
      source: `<RSLogix5000Content SchemaRevision="1.0" SoftwareRevision="34.01" TargetName="C" TargetType="Controller" ContainsContext="false"><Controller Use="Target" Name="C"><${collection}>${xml(edited)}</${collection}></Controller></RSLogix5000Content>` });
    const [expected] = api.diffDocuments(l5x(false), l5x(true)).typed![kind];
    const review = await prepare(present(source({ [path]: xml(false) }).input), present(source({ [path]: xml(true) }).input), [file(path)]);
    try {
      const [{ changes, changeKind }] = (await review.resolve(review.subjects[0].id)).entries;
      expect(changeKind).toBe('modified');
      expect(changes).toEqual(expected.propertyChanges);
      // Derived values, such as the category of a module, are not changes of their own.
      expect(changes.map(change => change.property)).toEqual(fields);
    } finally { review.dispose(); }
  });

  it.each(['previous', 'current'] as const)('retains an unavailable %s revision across a controller name edit', async missing => {
    const path = `${root}/${root}.xml`;
    const old = source(), current = source({ [path]: old.files[path].replace('Name="C"', 'Name="Renamed"') });
    const review = await api.prepareBoundedPreviewComparison({ identity: `unavailable-controller-${missing}`,
      previous: missing === 'previous' ? { state: 'unavailable', diagnostics: [] } : present(old.input),
      current: missing === 'current' ? { state: 'unavailable', diagnostics: [] } : present(current.input), files: [file(path)] });
    try {
      expect(review[missing].state).toBe('unavailable');
      expect(review.subjects[0].state).toBe('unavailable');
      expect(review.subjects[0].itemChanges).toEqual([]);
      const detail = await review.resolve(review.subjects[0].id);
      expect(detail.state).toBe('unavailable');
      expect(detail.entries.every(entry => entry.changeKind === undefined && entry.changes.length === 0)).toBe(true);
    } finally { review.dispose(); }
  });

  it.each(['missing name', 'duplicate roots'] as const)('does not infer controller changes from %s', async problem => {
    const path = `${root}/${root}.xml`;
    const old = source();
    const previousXml = problem === 'missing name' ? old.files[path].replace(' Name="C"', '')
      : old.files[path].replace('</RSLogix5000Content>', '<Controller Name="Other"/></RSLogix5000Content>');
    const previous = source({ [path]: previousXml });
    const current = source({ [path]: old.files[path].replace('Name="C"', 'Name="Renamed"') });
    const review = await prepare(present(previous.input), present(current.input), [file(path)]);
    try {
      expect(review.subjects[0].state).toBe('unavailable');
      expect(review.subjects[0].itemChanges).toEqual([]);
      const detail = await review.resolve(review.subjects[0].id);
      expect(detail.entries.every(entry => entry.changeKind === undefined && entry.changes.length === 0)).toBe(true);
      expect(detail.diagnostics.length).toBeGreaterThan(0);
    } finally { review.dispose(); }
  });

  it('releases the selected model cache when the expanded owner closes', async () => {
    const old = source(), current = source({ [timerPath]: timer(200) });
    const review = await prepare(present(old.input), present(current.input));
    const id = review.current.items.find(item => item.name === 'TIMER_Heartbeat')!.id;
    const first = await review.resolve(id);
    expect(await review.resolve(id)).toBe(first);
    review.releaseDetail();
    expect(await review.resolve(id)).not.toBe(first);
    review.dispose();
  });

  it('retires pending and queued detail work when the expanded owner closes', async () => {
    const old = source(), current = source({ [timerPath]: timer(200) });
    const read = current.input.readBytes;
    let block = false, unblock!: () => void, started!: () => void;
    const entered = new Promise<void>(resolve => { started = resolve; });
    const gate = new Promise<void>(resolve => { unblock = resolve; });
    current.input.readBytes = async (path, range) => {
      if (block && path === timerPath) { started(); await gate; }
      return read(path, range);
    };
    const review = await prepare(present(old.input), present(current.input));
    const id = review.current.items.find(item => item.name === 'TIMER_Heartbeat')!.id;
    block = true;
    const pending = review.resolve(id);
    await entered;
    const queued = review.resolve(id);
    review.releaseDetail();
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
    await expect(queued).rejects.toMatchObject({ name: 'AbortError' });
    block = false; unblock();
    expect((await review.resolve(id)).state).toBe('changed');
    review.dispose();
  });
  it.each(['17.00', '33.00', '34.01', '35.00'])('compares timer values without interpreting unrelated large values in v%s', async version => {
    const huge = `${root}/Tags/MBS.xml`;
    const old = source({ [huge]: '<Tag Name="MBS" DataType="DINT" Dimensions="99999"><Data>unrelated value</Data></Tag>' }, version);
    const current = source({ [huge]: old.files[huge], [timerPath]: timer(200) }, version);
    old.heavy.add(huge); current.heavy.add(huge);
    const review = await prepare(present(old.input), present(current.input));
    expect(review.subjects[0].state).toBe('changed');
    expect(JSON.stringify(review.subjects)).not.toContain('oldValue');
    const detail = await review.resolve(review.subjects[0].id);
    expect(detail.identity).toBe('captured-pair');
    expect(detail.entries[0].changes).toContainEqual(expect.objectContaining({ property: 'data' }));
    const values = detail.entries[0];
    expect(values.previous?.declaration?.model).toMatchObject({ kind: 'tag', value: { name: 'TIMER_Heartbeat', data: [{ values: [{ members: [{ name: 'PRE', value: '500' }, { name: 'ACC', value: '0' }] }] }] } });
    expect(values.current?.declaration?.model).toMatchObject({ kind: 'tag', value: { data: [{ values: [{ members: [{ name: 'PRE', value: '200' }, { name: 'ACC', value: '0' }] }] }] } });
    expect(old.reads).not.toContain(huge); expect(current.reads).not.toContain(huge);
    expect(review.current.items.some(item => item.name === 'MBS')).toBe(true);
    review.dispose();
    await expect(review.resolve(review.subjects[0].id)).rejects.toThrow(/closed|disposed/i);
  });

  it('retains protected AOI changes as source-only with exact paths and coverage', async () => {
    const old = source({ [aoiPath]: '<EncodedData EncodedType="AddOnInstructionDefinition" Name="A" EncryptionConfig="9">old</EncodedData>' });
    const current = source({ [aoiPath]: old.files[aoiPath].replace('>old<', '>new<') });
    const review = await prepare(present(old.input), present(current.input), [file(aoiPath)]);
    expect(review.subjects[0]).toMatchObject({ state: 'source-only', source: 'different' });
    expect(review.subjects[0].diagnostics).toContainEqual(expect.objectContaining({ code: 'PROTECTED_PREVIEW_CONTENT', path: aoiPath }));
    const detail = await review.resolve(review.subjects[0].id);
    expect(detail.entries.flatMap(entry => entry.changes)).toEqual([]);
    expect(detail.entries[0].current?.item).toMatchObject({ kind: 'protected', name: 'A', path: aoiPath,
      selection: { type: 'protected', attributes: { EncodedType: 'AddOnInstructionDefinition', Name: 'A', EncryptionConfig: '9' } } });
  });

  it('distinguishes unavailable history from proven absence', async () => {
    const current = source({ [timerPath]: timer(200) });
    const unavailable = await prepare({ state: 'unavailable', diagnostics: [] }, present(current.input), [file(timerPath, 'added')]);
    expect(unavailable.subjects[0].state).toBe('unavailable');
    expect(unavailable.subjects[0].itemChanges).toEqual([]);
    expect((await unavailable.resolve(unavailable.subjects[0].id)).entries.some(entry => entry.changeKind === 'added')).toBe(false);
    const absent = await prepare({ state: 'absent' }, present(current.input), [file(timerPath, 'added')]);
    expect(absent.subjects[0].state).toBe('changed');
    expect((await absent.resolve(absent.subjects[0].id)).entries[0].changeKind).toBe('added');
  });

  it.each(['added', 'removed'] as const)('marks selected context %s when the counterpart project is proven absent', async kind => {
    const available = source();
    const review = await api.prepareBoundedPreviewComparison({ identity: `one-sided-${kind}`,
      previous: kind === 'added' ? { state: 'absent' } : present(available.input),
      current: kind === 'removed' ? { state: 'absent' } : present(available.input), files: [] });
    const item = review[kind === 'added' ? 'current' : 'previous'].items.find(item => item.name === 'TIMER_Heartbeat')!;
    const detail = await review.resolve(item.id);
    expect(detail.state).toBe('changed');
    expect(detail.entries[0].changeKind).toBe(kind);
    expect(detail.entries[0][kind === 'added' ? 'previous' : 'current']).toBeUndefined();
    review.dispose();
  });

  it('keeps duplicate logical names uncertain rather than pairing physical occurrences', async () => {
    const old = source({ [`${root}/Tags/Alias.xml`]: timer(800) });
    const current = source({ [`${root}/Tags/Alias.xml`]: timer(800), [timerPath]: timer(200) });
    const review = await prepare(present(old.input), present(current.input));
    expect(review.subjects[0].state).toBe('unavailable');
    expect(review.subjects[0].diagnostics).toContainEqual(expect.objectContaining({ code: 'AMBIGUOUS_PREVIEW_CORRESPONDENCE' }));
    expect(review.subjects[0].itemChanges).toEqual([]);
  });

  it('does not invent inline parameter additions when historical declaration scope is unavailable', async () => {
    const old = source({ [programPath]: '<Program Name="P"><Parameters><EncodedData/></Parameters><Routines/></Program>' });
    const current = source({ [programPath]: '<Program Name="P"><Parameters><Parameter Name="Input" DataType="DINT" Usage="Input"/></Parameters><Routines/></Program>' });
    const review = await prepare(present(old.input), present(current.input), [file(programPath)]);
    expect(review.subjects[0].state).toBe('unavailable');
    const detail = await review.resolve(review.subjects[0].id);
    expect(detail.entries.some(entry => entry.changeKind === 'added')).toBe(false);
  });

  it('keeps formatting-only changes source-only and isolates malformed changed XML', async () => {
    const old = source();
    const formatting = source({ [timerPath]: timer(500).replace(/></g, '>\n<') });
    const formatted = await prepare(present(old.input), present(formatting.input));
    expect(formatted.subjects[0].state).toBe('source-only');
    expect(formatted.subjects[0].itemChanges).toEqual([]);
    const invalid = source({ [timerPath]: '<Tag Name="TIMER_Heartbeat" DataType="TIMER"><Data></Tag>' });
    const review = await prepare(present(old.input), present(invalid.input));
    expect(review.subjects[0].state).toBe('unavailable');
    expect((await review.resolve(review.subjects[0].id)).entries.some(entry => entry.changeKind === 'removed')).toBe(false);
  });

  it('keeps ST descriptor fields separate from sidecar body changes', async () => {
    const descriptor = (description: string) => `<Routine Name="Logic" Type="ST"><Description>${description}</Description><STContent/></Routine>`;
    const old = source({ [programPath]: '<Program Name="P"><Tags/><Routines/></Program>', [routinePath]: descriptor('Before'), [stPath]: 'Count := 1;\r\n' });
    const current = source({ [programPath]: old.files[programPath], [routinePath]: descriptor('After'), [stPath]: 'Count := 2;\r\n' });
    const review = await prepare(present(old.input), present(current.input), [file(routinePath), file(stPath)]);
    const descriptorDetail = await review.resolve(review.subjects[0].id);
    expect(descriptorDetail.entries[0].routineDiff?.propertyChanges).toContainEqual({ property: 'description', oldValue: 'Before', newValue: 'After' });
    expect(descriptorDetail.entries[0].routineDiff?.stDiff).toBeUndefined();
    const bodyDetail = await review.resolve(review.subjects[1].id);
    expect(bodyDetail.entries[0].routineDiff?.stDiff).toMatchObject({ oldText: 'Count := 1;\n', newText: 'Count := 2;\n' });
    expect(bodyDetail.entries[0].routineDiff?.propertyChanges).toBeUndefined();
    const routine = review.current.items.find(item => item.kind === 'routine' && item.path === routinePath)!;
    const combined = (await review.resolve(routine.id)).entries[0];
    expect(combined.changes).toEqual([{ property: 'description', oldValue: 'Before', newValue: 'After' }]);
    expect(combined.routineDiff?.propertyChanges).toEqual(combined.changes);
    expect(combined.routineDiff?.stDiff).toEqual(bodyDetail.entries[0].routineDiff?.stDiff);
    expect(combined.routineDiff?.editComparisons).toBeUndefined();
  });

  it('retains task assignment context and direct scheduled-program order', async () => {
    const taskPath = `${root}/Tasks/Main.xml`;
    const old = source({ [programPath]: '<Program Name="P" ExecutingTaskName="Main"><Tags/><Routines/></Program>', [taskPath]: '<Task Name="Main" Type="CONTINUOUS"><ScheduledPrograms><ScheduledProgram Name="P"/></ScheduledPrograms></Task>' });
    const current = source({ [programPath]: old.files[programPath], [taskPath]: old.files[taskPath].replace('Type="CONTINUOUS"', 'Type="PERIODIC" Rate="50"') });
    const review = await prepare(present(old.input), present(current.input), [file(taskPath)]);
    const detail = await review.resolve(review.subjects[0].id);
    expect(detail.entries[0].current?.properties?.assignmentContext).toMatchObject({ available: true, programs: [{ name: 'P', executingTaskName: 'Main' }] });
    expect(detail.entries[0].changes).toContainEqual(expect.objectContaining({ property: 'type', oldValue: 'Continuous', newValue: 'Periodic' }));
  });

  it('reports a verified program move through task schedules while preserving both declared assignments', async () => {
    const taskA = `${root}/Tasks/A.xml`, taskB = `${root}/Tasks/B.xml`;
    const program = (task: string) => `<Program Name="P" ExecutingTaskName="${task}"><Tags/><Routines/></Program>`;
    const task = (name: string, scheduled: boolean) => `<Task Name="${name}" Type="CONTINUOUS"><ScheduledPrograms>${scheduled
      ? '<ScheduledProgram Name="P"/>' : ''}</ScheduledPrograms></Task>`;
    const old = source({ [programPath]: program('A'), [taskA]: task('A', true), [taskB]: task('B', false) });
    const current = source({ [programPath]: program('B'), [taskA]: task('A', false), [taskB]: task('B', true) });
    const review = await prepare(present(old.input), present(current.input), [file(programPath), file(taskA), file(taskB)]);
    expect(review.subjects.map(subject => subject.state)).toEqual(['source-only', 'changed', 'changed']);
    const selected = review.current.items.find(item => item.kind === 'program')!;
    const detail = await review.resolve(selected.id);
    expect(detail.entries).toHaveLength(1);
    expect(detail.entries[0].changes).toEqual([]);
    expect(detail.entries[0].changeKind).toBeUndefined();
    for (const [side, assignment] of [['previous', 'A'], ['current', 'B']] as const) {
      const properties = detail.entries[0][side]?.properties;
      expect(properties?.model).toMatchObject({ kind: 'program', value: { name: 'P', executingTaskName: assignment } });
      expect(properties?.assignmentContext?.available).toBe(true);
      expect(properties?.sourceElements?.find(element => element.sourcePath === properties.sourceElementPath)?.attributes.ExecutingTaskName).toBe(assignment);
    }
    for (const [position, before, after] of [[1, ['P'], []], [2, [], ['P']]] as const) {
      const taskDetail = await review.resolve(review.subjects[position].id);
      expect(taskDetail.entries[0].changes).toEqual([{ property: 'scheduledProgramNames', oldValue: before, newValue: after }]);
    }
    review.dispose();
  });

  it.each(['previous', 'current'] as const)('keeps declared assignment changes when %s task evidence is conflicting, ambiguous, or unavailable', async side => {
    const taskA = `${root}/Tasks/A.xml`, taskB = `${root}/Tasks/B.xml`;
    const program = (task: string) => `<Program Name="P" ExecutingTaskName="${task}"><Tags/><Routines/></Program>`;
    const task = (name: string, scheduled: string) => `<Task Name="${name}" Type="CONTINUOUS"><ScheduledPrograms>${scheduled}</ScheduledPrograms></Task>`;
    const scheduled = '<ScheduledProgram Name="P"/>';
    const oldFiles = { [programPath]: program('A'), [taskA]: task('A', scheduled), [taskB]: task('B', '') };
    const newFiles = { [programPath]: program('B'), [taskA]: task('A', ''), [taskB]: task('B', scheduled) };
    const assignedPath = side === 'previous' ? taskA : taskB, otherPath = side === 'previous' ? taskB : taskA;
    const assignedName = side === 'previous' ? 'A' : 'B', otherName = side === 'previous' ? 'B' : 'A';
    const controls = [
      { name: 'conflicting schedule', files: { [assignedPath]: task(assignedName, ''), [otherPath]: task(otherName, scheduled) }, available: true },
      { name: 'duplicate scheduled reference', files: { [assignedPath]: task(assignedName, scheduled + scheduled) }, available: true },
      { name: 'case-variant scheduled reference', files: { [assignedPath]: task(assignedName, scheduled + '<ScheduledProgram Name="p"/>') }, available: true },
      { name: 'duplicate task name', files: { [otherPath]: task(assignedName, '') }, available: true },
      { name: 'unavailable scheduled header', files: { [assignedPath]: task(assignedName, '<ScheduledProgram/>') }, available: false },
      { name: 'empty scheduled name', files: { [assignedPath]: task(assignedName, '<ScheduledProgram Name=""/>') }, available: false },
    ];
    for (const control of controls) {
      const old = source({ ...oldFiles, ...(side === 'previous' ? control.files : {}) });
      const current = source({ ...newFiles, ...(side === 'current' ? control.files : {}) });
      const review = await prepare(present(old.input), present(current.input), [file(programPath)]);
      const selected = review.current.items.find(item => item.kind === 'program')!;
      const detail = await review.resolve(selected.id);
      for (const [revision, assignment] of [['previous', 'A'], ['current', 'B']] as const) {
        const properties = detail.entries[0][revision]?.properties;
        expect(properties?.model, control.name).toMatchObject({ kind: 'program', value: { name: 'P', executingTaskName: assignment } });
        expect(properties?.assignmentContext?.available, control.name).toBe(revision === side ? control.available : true);
        expect(properties?.sourceElements?.find(element => element.sourcePath === properties.sourceElementPath)?.attributes.ExecutingTaskName, control.name).toBe(assignment);
      }
      expect(detail.diagnostics.length, control.name).toBeGreaterThan(0);
      expect(review.subjects[0].state, control.name).toBe('changed');
      expect(detail.state, control.name).toBe('changed');
      expect(detail.entries[0].changes, control.name).toEqual([{ property: 'executingTaskName', oldValue: 'A', newValue: 'B' }]);
      review.dispose();
    }
  });

  it('does not attribute dependency-derived FBD port changes to a whitespace-only caller', async () => {
    const owner = (usage: string) => `<AddOnInstructionDefinition Name="A"><Parameters><Parameter Name="Value" DataType="DINT" Usage="${usage}" Visible="true" Required="true"/></Parameters><LocalTags/><Routines/></AddOnInstructionDefinition>`;
    const caller = '<Routine Name="Logic" Type="FBD"><FBDContent><Sheet Number="1"><AddOnInstruction ID="1" X="0" Y="0" Name="A" Operand="Instance" VisiblePins="Value"/></Sheet></FBDContent></Routine>';
    const old = source({ [programPath]: '<Program Name="P"><Tags/><Routines/></Program>', [aoiPath]: owner('Input'), [routinePath]: caller });
    const current = source({ [programPath]: old.files[programPath], [aoiPath]: owner('Output'), [routinePath]: caller.replace(/></g, '>\n<') });
    const review = await prepare(present(old.input), present(current.input), [file(aoiPath), file(routinePath)]);
    expect(review.subjects.map(subject => subject.file.path)).toEqual([aoiPath, routinePath]);
    expect(review.subjects[0].state).toBe('changed');
    expect(review.subjects[1].state).toBe('source-only');
    const detail = await review.resolve(review.subjects[1].id);
    expect(detail.entries[0].routineDiff).toBeUndefined();
    expect(detail.entries[0].previous?.routine?.routine?.fbd?.sheets[0].elements[0]).toMatchObject({ ports: [expect.objectContaining({ direction: 'input' })] });
    expect(detail.entries[0].current?.routine?.routine?.fbd?.sheets[0].elements[0]).toMatchObject({ ports: [expect.objectContaining({ direction: 'output' })] });
  });

  it('uses side-specific inventories for renamed physical paths and rejects unsafe file subjects', async () => {
    const old = source(), renamed = `${root}/Tags/Physical.xml`;
    const current = source({ [renamed]: timer(200) });
    delete current.files[timerPath];
    const currentInput = { ...current.input, entries: current.input.entries.filter(entry => entry.path !== timerPath) };
    const review = await prepare(present(old.input), present(currentInput), [file(renamed, 'renamed', timerPath), file('../outside.xml')]);
    expect(review.subjects[0]).toMatchObject({ state: 'changed', file: { oldPath: timerPath, path: renamed } });
    const detail = await review.resolve(review.subjects[0].id);
    expect(detail.entries[0].previous?.item.path).toBe(timerPath);
    expect(detail.entries[0].current?.item.path).toBe(renamed);
    expect(review.subjects[1].state).toBe('unavailable');
  });

  it('serializes jobs, cancels superseded work and refuses results after disposal', async () => {
    const old = source(), current = source({ [timerPath]: timer(200) });
    const review = await prepare(present(old.input), present(current.input));
    const controller = new AbortController(); controller.abort();
    await expect(review.resolve(review.subjects[0].id, controller.signal)).rejects.toMatchObject({ name: 'AbortError' });
    const pending = review.resolve(review.subjects[0].id);
    review.dispose();
    await expect(pending).rejects.toThrow(/closed|disposed|cancel/i);
  });

  it('retains the actual node-budget diagnostic and keeps another subject usable', async () => {
    const oversizedPath = `${root}/Tags/Oversized.xml`;
    const body = '<Tag Name="Oversized" DataType="DINT"><Data>' + '<X/>'.repeat(300_001) + '</Data></Tag>';
    const old = source({ [oversizedPath]: body });
    const current = source({ [oversizedPath]: body, [timerPath]: timer(200) });
    const review = await prepare(present(old.input), present(current.input), [file(oversizedPath), file()]);
    expect(review.subjects[0].state).toBe('unavailable');
    expect(review.subjects[0].diagnostics).toContainEqual(expect.objectContaining({ code: 'XML_NODE_LIMIT_EXCEEDED', path: oversizedPath }));
    expect(review.subjects[0].diagnostics.find(issue => issue.code === 'XML_NODE_LIMIT_EXCEEDED')?.message).toContain('shared limit of 300,000');
    expect(review.subjects[1].state).toBe('changed');
    expect((await review.resolve(review.subjects[1].id)).entries[0].changes).toContainEqual(expect.objectContaining({ property: 'data' }));
  });

  it('preserves only trusted item correspondence for Raw after a selected value exceeds its budget', async () => {
    const path = `${root}/Tags/MBS.xml`;
    const body = '<Tag Name="MBS" DataType="DINT"><Data>' + '<X/>'.repeat(300_001) + '</Data></Tag>';
    const old = source({ [path]: body }), current = source({ [path]: body });
    const review = await prepare(present(old.input), present(current.input), [file(path)]);
    const before = review.previous.items.find(item => item.path === path)!;
    const after = review.current.items.find(item => item.path === path)!;
    const detail = await review.resolve(after.id);
    expect(detail.state).toBe('unavailable');
    expect(detail.diagnostics).toContainEqual(expect.objectContaining({ code: 'XML_NODE_LIMIT_EXCEEDED', path }));
    expect(detail.entries).toEqual([{ previous: { item: before }, current: { item: after }, changes: [] }]);
    expect(detail.entries[0].changeKind).toBeUndefined();
    expect(detail.entries[0].previous?.declaration).toBeUndefined();
    expect(detail.entries[0].current?.declaration).toBeUndefined();
    review.dispose();
  });

  it('summarizes only changed inline declarations while preserving complete physical ownership', async () => {
    const owner = (usage: string) => `<Program Name="P"><Parameters><Parameter Name="A" DataType="DINT" Usage="${usage}"/><Parameter Name="B" DataType="DINT" Usage="Input"/></Parameters><Routines/></Program>`;
    const old = source({ [programPath]: owner('Input') }), current = source({ [programPath]: owner('Output') });
    const review = await prepare(present(old.input), present(current.input), [file(programPath)]);
    const detail = await review.resolve(review.subjects[0].id);
    expect(detail.entries.filter(entry => entry.changeKind).map(entry => entry.current?.item.name)).toEqual(['A']);
    const before = review.previous.items.find(item => item.path === programPath && item.kind === 'parameter' && item.name === 'A')!;
    const after = review.current.items.find(item => item.path === programPath && item.kind === 'parameter' && item.name === 'A')!;
    expect(review.subjects[0].itemChanges).toEqual([{ previousId: before.id, currentId: after.id, kind: 'modified' }]);
    expect(review.subjects[0].file.path).toBe(programPath);
    expect(review.subjects[0].previousIds).toHaveLength(3);
    expect(review.subjects[0].currentIds).toHaveLength(3);
    expect(JSON.stringify(review.subjects[0].itemChanges)).not.toContain('oldValue');
    review.dispose();
  });

  it.each(['added', 'removed'] as const)('retains only the applicable revision for a verified %s declaration', async kind => {
    const owner = (extra: boolean) => `<Program Name="P"><Parameters><Parameter Name="Unchanged" DataType="DINT" Usage="Input"/>${extra
      ? '<Parameter Name="Delta" DataType="DINT" Usage="Input"/>' : ''}</Parameters><Routines/></Program>`;
    const old = source({ [programPath]: owner(kind === 'removed') });
    const current = source({ [programPath]: owner(kind === 'added') });
    const review = await prepare(present(old.input), present(current.input), [file(programPath)]);
    const side = kind === 'added' ? 'current' : 'previous';
    const item = review[side].items.find(item => item.name === 'Delta')!;
    expect(review.subjects[0]).toMatchObject({ state: 'changed', file: { path: programPath } });
    expect(review.subjects[0].itemChanges).toEqual([{ [`${side}Id`]: item.id, kind }]);
    const detail = await review.resolve(item.id);
    expect(detail.entries).toHaveLength(1);
    expect(detail.entries[0].changeKind).toBe(kind);
    expect(detail.entries[0][kind === 'added' ? 'previous' : 'current']).toBeUndefined();
    review.dispose();
  });

  it('retains distinct verified pairs for equal names across owners and declaration kinds', async () => {
    const otherProgramPath = `${root}/Programs/Q/Q.xml`;
    const owner = (name: string, usage: string) => `<Program Name="${name}"><Parameters><Parameter Name="Same" DataType="DINT" Usage="${usage}"/></Parameters><LocalTags><LocalTag Name="Same" DataType="DINT"><Description>${usage}</Description></LocalTag></LocalTags><Routines/></Program>`;
    const old = source({ [programPath]: owner('P', 'Input'), [otherProgramPath]: owner('Q', 'Input') });
    const current = source({ [programPath]: owner('P', 'Output'), [otherProgramPath]: owner('Q', 'Output') });
    const review = await prepare(present(old.input), present(current.input), [file(programPath), file(otherProgramPath)]);
    for (const subject of review.subjects) {
      expect(subject.itemChanges).toHaveLength(2);
      for (const pair of subject.itemChanges) {
        const before = review.previous.items.find(item => item.id === pair.previousId)!;
        const after = review.current.items.find(item => item.id === pair.currentId)!;
        expect(before).toMatchObject({ path: subject.file.path, name: 'Same', kind: after.kind });
        expect(after).toMatchObject({ path: subject.file.path, name: 'Same' });
        expect(pair.kind).toBe('modified');
      }
    }
    const pairs = review.subjects.flatMap(subject => subject.itemChanges);
    expect(new Set(pairs.map(pair => pair.previousId)).size).toBe(4);
    expect(new Set(pairs.map(pair => pair.currentId)).size).toBe(4);
    expect(JSON.stringify(review.subjects)).not.toMatch(/oldValue|newValue|model|sourceElements/);
    review.dispose();
  });

  it('keeps prepared summaries compact and evicts prior normalized detail pairs', async () => {
    const paths = Array.from({ length: 24 }, (_, index) => `${root}/Tags/Timer${index}.xml`);
    const values = (pre: number) => Object.fromEntries(paths.map((path, index) => [path, timer(pre).replace('Name="TIMER_Heartbeat"', `Name="Timer${index}"`)]));
    const old = source(values(500)), current = source(values(200));
    const review = await prepare(present(old.input), present(current.input), paths.map(path => file(path)));
    expect(review.subjects.every(subject => subject.state === 'changed')).toBe(true);
    expect(JSON.stringify(review.subjects)).not.toContain('oldValue');
    old.reads.length = 0;
    const first = await review.resolve(review.subjects[0].id);
    expect(await review.resolve(review.subjects[0].id)).toBe(first);
    expect(old.reads.filter(path => path === paths[0])).toHaveLength(1);
    await review.resolve(review.subjects[1].id);
    expect(await review.resolve(review.subjects[0].id)).not.toBe(first);
    expect(old.reads.filter(path => path === paths[0])).toHaveLength(2);
  });

  it('never accepts another captured pair\'s selection identifiers', async () => {
    const old = source(), current = source({ [timerPath]: timer(200) });
    const first = await prepare(present(old.input), present(current.input));
    const second = await api.prepareBoundedPreviewComparison({ identity: 'replacement-pair', previous: present(old.input), current: present(current.input), files: [file()] });
    await expect(second.resolve(first.subjects[0].id)).rejects.toThrow(/belong/);
    await expect(second.resolve(first.current.items.find(item => item.path === timerPath)!.id)).rejects.toThrow(/belong/);
  });

  it('keeps ladder online-edit bodies separate despite repeated rung numbers', async () => {
    const xml = (text: string) => '<Routine Name="Logic" Type="RLL"><RLLContent OnlineEditType="Original"><Rung Number="0" Type="N"><Text><![CDATA[NOP();]]></Text></Rung></RLLContent><RLLContent OnlineEditType="Pending"><Rung Number="0" Type="N"><Text><![CDATA[' + text + ']]></Text></Rung></RLLContent></Routine>';
    const old = source({ [programPath]: '<Program Name="P"><Tags/><Routines/></Program>', [routinePath]: xml('OTE(Bit);') });
    const current = source({ [programPath]: old.files[programPath], [routinePath]: xml('XIC(Bit);') });
    const review = await prepare(present(old.input), present(current.input), [file(routinePath)]);
    const detail = await review.resolve(review.subjects[0].id);
    expect(detail.entries[0].routineDiff?.editComparisons).toEqual([
      expect.objectContaining({ onlineEditType: 'Original', state: 'unchanged' }),
      expect.objectContaining({ onlineEditType: 'Pending', state: 'changed' }),
    ]);
  });

  it('compares the readable ladder of a routine that also holds encoded content', async () => {
    const xml = (operand: string, encoded: string) => `<Routine Name="Logic" Type="RLL"><RLLContent><Rung Number="0" Type="N"><Text><![CDATA[XIC(${operand});]]></Text></Rung></RLLContent>${encoded}</Routine>`;
    for (const encoded of ['<EncodedData/>', '<EncodedData Name="Hidden" EncryptionConfig="7">raw&amp;\r\n<![CDATA[opaque]]></EncodedData>']) {
      const old = source({ [programPath]: '<Program Name="P"><Tags/><Routines/></Program>', [routinePath]: xml('First', encoded) });
      const current = source({ [programPath]: old.files[programPath], [routinePath]: xml('Second', encoded) });
      const review = await prepare(present(old.input), present(current.input), [file(routinePath)]);
      expect(review.subjects[0].state).toBe('changed');
      const { entries: [entry] } = await review.resolve(review.subjects[0].id);
      expect(entry.routineDiff).toMatchObject({ name: 'Logic', kind: 'modified' });
      expect(entry.current!.routine!.comparisonDocument!.encodedData).toEqual([expect.objectContaining({
        sourcePath: '/Routine/EncodedData[1]', containerPath: '/Routine',
        attributes: encoded === '<EncodedData/>' ? {} : { Name: 'Hidden', EncryptionConfig: '7' },
        payload: encoded === '<EncodedData/>' ? '' : 'raw&amp;\r\nopaque',
      })]);
    }
  });

  it('restricts each ST variant sidecar to its own edit body', async () => {
    const original = stPath.replace('.st', '.Original.st'), pending = stPath.replace('.st', '.Pending.st');
    const xml = '<Routine Name="Logic" Type="ST"><STContent OnlineEditType="Original"/><STContent OnlineEditType="Pending"/></Routine>';
    const old = source({ [programPath]: '<Program Name="P"><Tags/><Routines/></Program>', [routinePath]: xml, [original]: 'Count := 1;', [pending]: 'Count := 10;' });
    const current = source({ [programPath]: old.files[programPath], [routinePath]: xml, [original]: 'Count := 1; ', [pending]: 'Count := 20;' });
    const review = await prepare(present(old.input), present(current.input), [file(original), file(pending)]);
    expect(review.subjects.map(subject => subject.state)).toEqual(['changed', 'changed']);
    const detail = await review.resolve(review.subjects[1].id);
    expect(detail.entries[0].routineDiff?.editComparisons).toEqual([expect.objectContaining({ onlineEditType: 'Pending', state: 'changed' })]);
  });

  it('combines Git-owned descriptor and sidecar edits once without including an unchanged default sidecar', async () => {
    const original = stPath.replace('.st', '.Original.st');
    const xml = (description: string, value: number) => `<Routine Name="Logic" Type="ST"><Description>${description}</Description><STContent OnlineEditType="Original"/><STContent OnlineEditType="Pending"><Line Number="0"><![CDATA[PendingValue := ${value};]]></Line></STContent></Routine>`;
    const old = source({ [programPath]: '<Program Name="P"><Tags/><Routines/></Program>', [routinePath]: xml('Before', 10), [original]: 'OriginalValue := 1;', [stPath]: 'DefaultValue := 1;' });
    const current = source({ [programPath]: old.files[programPath], [routinePath]: xml('After', 20), [original]: 'OriginalValue := 2;', [stPath]: old.files[stPath] });
    const review = await prepare(present(old.input), present(current.input), [file(routinePath), file(original)]);
    const descriptor = (await review.resolve(review.subjects[0].id)).entries[0];
    expect(descriptor.routineDiff?.propertyChanges).toEqual([{ property: 'description', oldValue: 'Before', newValue: 'After' }]);
    expect(descriptor.routineDiff?.editComparisons).toEqual([expect.objectContaining({ onlineEditType: 'Pending', state: 'changed' })]);
    const sidecar = (await review.resolve(review.subjects[1].id)).entries[0];
    expect(sidecar.routineDiff?.propertyChanges).toBeUndefined();
    expect(sidecar.routineDiff?.editComparisons).toEqual([expect.objectContaining({ onlineEditType: 'Original', state: 'changed' })]);
    const routine = review.current.items.find(item => item.kind === 'routine' && item.path === routinePath)!;
    const combined = (await review.resolve(routine.id)).entries[0];
    expect(combined.changes).toEqual(descriptor.changes);
    expect(combined.routineDiff?.propertyChanges).toEqual(descriptor.routineDiff?.propertyChanges);
    expect(combined.routineDiff?.editComparisons).toEqual([
      expect.objectContaining({ onlineEditType: 'Original', state: 'changed' }),
      expect.objectContaining({ onlineEditType: 'Pending', state: 'changed' }),
    ]);
    expect(combined.routineDiff?.stDiff).toBeUndefined();
  });

  it('keeps a caller outside Git subjects context-only with both revision-specific FBD interfaces', async () => {
    const owner = (usage: string) => `<AddOnInstructionDefinition Name="A"><Parameters><Parameter Name="Value" DataType="DINT" Usage="${usage}" Visible="true" Required="true"/></Parameters><LocalTags/><Routines/></AddOnInstructionDefinition>`;
    const caller = '<Routine Name="Logic" Type="FBD"><FBDContent><Sheet Number="1"><AddOnInstruction ID="1" X="0" Y="0" Name="A" Operand="Instance" VisiblePins="Value"/></Sheet></FBDContent></Routine>';
    const old = source({ [programPath]: '<Program Name="P"><Tags/><Routines/></Program>', [aoiPath]: owner('Input'), [routinePath]: caller });
    const current = source({ [programPath]: old.files[programPath],
      [aoiPath]: owner('Output').replace('<LocalTags/>', '<LocalTags><LocalTag DataType="DINT"/></LocalTags>'), [routinePath]: caller });
    const review = await prepare(present(old.input), present(current.input), [file(aoiPath)]);
    const item = review.current.items.find(item => item.kind === 'routine' && item.path === routinePath)!;
    const detail = await review.resolve(item.id);
    expect(detail.state).toBe('context');
    expect(detail.entries[0].changes).toEqual([]);
    expect(detail.entries[0].routineDiff).toBeUndefined();
    expect(detail.entries[0].changeKind).toBeUndefined();
    expect(detail.entries[0].previous?.routine?.routine?.fbd?.sheets[0].elements[0]).toMatchObject({ ports: [expect.objectContaining({ direction: 'input' })] });
    expect(detail.entries[0].current?.routine?.routine?.fbd?.sheets[0].elements[0]).toMatchObject({ ports: [expect.objectContaining({ direction: 'output' })] });
  });

  it('restricts routine navigation changes to its Git-reported physical descriptor', async () => {
    const descriptor = (text: string) => `<Routine Name="Logic" Type="ST"><Description>${text}</Description><STContent/></Routine>`;
    const old = source({ [programPath]: '<Program Name="P"><Tags/><Routines/></Program>', [routinePath]: descriptor('Before'), [stPath]: 'Count := 1;' });
    const current = source({ [programPath]: old.files[programPath], [routinePath]: descriptor('After'), [stPath]: 'Count := 2;' });
    const review = await prepare(present(old.input), present(current.input), [file(routinePath)]);
    const item = review.current.items.find(item => item.kind === 'routine' && item.path === routinePath)!;
    const detail = await review.resolve(item.id);
    expect(detail.entries[0].routineDiff?.propertyChanges).toContainEqual({ property: 'description', oldValue: 'Before', newValue: 'After' });
    expect(detail.entries[0].routineDiff?.stDiff).toBeUndefined();
  });

  it('keeps canonical Git paths separate from backslash-bearing source adapter paths', async () => {
    const adapt = (input: VerifiedExplodedPreviewSource): VerifiedExplodedPreviewSource => ({ ...input,
      entries: input.entries.map(entry => ({ ...entry, path: entry.path.replaceAll('/', '\\') })),
      async readBytes(path, range) { expect(path).toContain('\\'); return input.readBytes(path.replaceAll('\\', '/'), range); },
      async readXmlHeader(path, maxBytes) { expect(path).toContain('\\'); return input.readXmlHeader!(path.replaceAll('\\', '/'), maxBytes); },
      async readXmlMetadata(path, paths, maxBytes) { expect(path).toContain('\\'); return input.readXmlMetadata!(path.replaceAll('\\', '/'), paths, maxBytes); },
    });
    const old = source(), current = source({ [timerPath]: timer(200) });
    const review = await prepare(present(adapt(old.input)), present(adapt(current.input)));
    expect(review.subjects[0].state).toBe('changed');
    expect(review.subjects[0].source).toBe('different');
    expect((await review.resolve(review.subjects[0].id)).entries[0].current?.item.path).toBe(timerPath);
  });

  it('keeps an unknown physical subject local while supported files retain Pretty', async () => {
    const path = `${root}/operator.notes`;
    const old = source({ [path]: 'old note' }), current = source({ [path]: 'new note', [timerPath]: timer(200) });
    const review = await prepare(present(old.input), present(current.input), [file(path), file()]);
    expect(review.subjects[0].state).toBe('unavailable');
    expect(review.subjects[1].state).toBe('changed');
    expect((await review.resolve(review.subjects[1].id)).entries[0].current?.declaration?.model).toMatchObject({ kind: 'tag' });
  });

  it('keeps byte-identical physical renames source-only without inventing a semantic edit', async () => {
    const renamed = `${root}/Tags/NewPhysicalName.xml`;
    const old = source(), current = source({ [renamed]: timer(500) });
    const input = { ...current.input, entries: current.input.entries.filter(entry => entry.path !== timerPath) };
    const review = await prepare(present(old.input), present(input), [file(renamed, 'renamed', timerPath)]);
    expect(review.subjects[0]).toMatchObject({ state: 'source-only', source: 'identical' });
    const detail = await review.resolve(review.subjects[0].id);
    expect(detail.entries[0].changes).toEqual([]);
    expect(detail.entries[0].changeKind).toBeUndefined();
  });

  it('binds job cancellation to the underlying immutable source callbacks', async () => {
    const old = source(), current = source({ [timerPath]: timer(200) });
    const observed: AbortSignal[] = [];
    let block = false, cancelled = false;
    let started!: () => void;
    const waiting = new Promise<void>(resolve => { started = resolve; });
    const read = old.input.readBytes;
    old.input.withSignal = signal => ({ ...old.input, async readBytes(path, range) {
      observed.push(signal);
      if (block && path === timerPath) return await new Promise<Uint8Array>((_resolve, reject) => {
        signal.addEventListener('abort', () => { cancelled = true; reject(new DOMException('Cancelled', 'AbortError')); }, { once: true });
        started();
      });
      return read(path, range);
    } });
    const review = await prepare(present(old.input), present(current.input));
    expect(observed.length).toBeGreaterThan(0);
    block = true;
    const controller = new AbortController();
    const pending = review.resolve(review.subjects[0].id, controller.signal);
    await waiting;
    controller.abort();
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
    expect(cancelled).toBe(true);
    expect(observed.at(-1)?.aborted).toBe(true);
  });

  it.each(['abort', 'dispose'] as const)('releases other reviews after %s when a supplier ignores cancellation', async cancellation => {
    const old = source(), current = source({ [timerPath]: timer(200) });
    let block = false;
    let started!: () => void, release!: (bytes: Uint8Array) => void;
    const entered = new Promise<void>(resolve => { started = resolve; });
    const stalled = new Promise<Uint8Array>(resolve => { release = resolve; });
    const read = old.input.readBytes;
    old.input.readBytes = async (path, range) => {
      if (block && path === timerPath) { started(); return stalled; }
      return read(path, range);
    };
    // withSignal is optional: this supplier deliberately never observes it.
    expect(old.input.withSignal).toBeUndefined();
    const review = await prepare(present(old.input), present(current.input));
    const currentReads = current.reads.length;
    block = true;
    const controller = new AbortController();
    const outcome = review.resolve(review.subjects[0].id, controller.signal)
      .then(value => ({ value }), error => ({ error }));
    await entered;
    if (cancellation === 'abort') controller.abort();
    else review.dispose();
    let unrelated: Awaited<ReturnType<typeof prepare>> | undefined;
    try {
      const settled = await Promise.race([outcome, new Promise<'blocked'>(resolve => setTimeout(() => resolve('blocked'), 100))]);
      expect(settled).toMatchObject({ error: { name: 'AbortError' } });
      unrelated = await prepare(present(source().input), present(source({ [timerPath]: timer(100) }).input));
      expect((await unrelated.resolve(unrelated.subjects[0].id)).state).toBe('changed');

      let inspectedLateBytes = false;
      const late = encode(timer(500));
      Object.defineProperty(late, 'length', { get() { inspectedLateBytes = true; return late.byteLength; } });
      release(late);
      await new Promise(resolve => setTimeout(resolve, 0));
      expect(inspectedLateBytes).toBe(false);
      expect(current.reads).toHaveLength(currentReads);
    } finally {
      release(encode(timer(500)));
      await outcome;
      review.dispose();
      unrelated?.dispose();
    }
  });

  it.each(['source comparison', 'protected owner'] as const)('cancels capture preparation blocked in %s without waiting for its supplier', async phase => {
    const old = source({ [aoiPath]: '<EncodedData EncodedType="AddOnInstructionDefinition" Name="A">old</EncodedData>' });
    const current = source({ [aoiPath]: old.files[aoiPath].replace('>old<', '>new<'), [timerPath]: timer(200) });
    let started!: () => void, release!: (bytes: Uint8Array) => void;
    const entered = new Promise<void>(resolve => { started = resolve; });
    const stalled = new Promise<Uint8Array>(resolve => { release = resolve; });
    const read = old.input.readBytes, readMetadata = old.input.readXmlMetadata!;
    if (phase === 'source comparison') old.input.readBytes = async (path, range) => {
      if (path === timerPath) { started(); return stalled; }
      return read(path, range);
    };
    else old.input.readXmlMetadata = async (path, ...request) => {
      if (path === aoiPath) { started(); return stalled; }
      return readMetadata(path, ...request);
    };
    const controller = new AbortController();
    const outcome = api.prepareBoundedPreviewComparison({ identity: 'cancelled-capture', previous: present(old.input),
      current: present(current.input), files: [file()], signal: controller.signal })
      .then(value => ({ value }), error => ({ error }));
    await entered;
    controller.abort();
    let unrelated: Awaited<ReturnType<typeof prepare>> | undefined;
    try {
      const settled = await Promise.race([outcome, new Promise<'blocked'>(resolve => setTimeout(() => resolve('blocked'), 100))]);
      expect(settled).toMatchObject({ error: { name: 'AbortError' } });
      unrelated = await prepare(present(source().input), present(source({ [timerPath]: timer(100) }).input));
      expect(unrelated.subjects[0].state).toBe('changed');
      let inspectedLateBytes = false;
      const late = encode(phase === 'source comparison' ? timer(500) : '<EncodedData Name="A"/>');
      Object.defineProperty(late, 'length', { get() { inspectedLateBytes = true; return late.byteLength; } });
      release(late);
      await new Promise(resolve => setTimeout(resolve, 0));
      expect(inspectedLateBytes).toBe(false);
    } finally {
      release(encode(phase === 'source comparison' ? timer(500) : '<EncodedData Name="A"/>'));
      const settled = await outcome;
      if ('value' in settled) settled.value.dispose();
      unrelated?.dispose();
    }
  });

  it('retains XML-owned ST edit bodies when an independent default sidecar exists', async () => {
    const xml = (pre: number) => `<Routine Name="Logic" Type="ST"><STContent OnlineEditType="Original"><Line Number="0"><![CDATA[OriginalValue := ${pre};]]></Line></STContent><STContent OnlineEditType="Pending"><Line Number="0"><![CDATA[PendingValue := 30;]]></Line></STContent></Routine>`;
    const old = source({ [programPath]: '<Program Name="P"><Tags/><Routines/></Program>', [routinePath]: xml(10), [stPath]: 'DefaultValue := 1;' });
    const current = source({ [programPath]: old.files[programPath], [routinePath]: xml(20), [stPath]: old.files[stPath] });
    const review = await prepare(present(old.input), present(current.input), [file(routinePath)]);
    expect(review.subjects[0].state).toBe('changed');
    const detail = await review.resolve(review.subjects[0].id);
    expect(detail.entries[0].routineDiff?.editComparisons).toEqual([
      expect.objectContaining({ onlineEditType: 'Original', state: 'changed', diff: expect.objectContaining({ stDiff: { oldText: 'OriginalValue := 10;', newText: 'OriginalValue := 20;' } }) }),
      expect.objectContaining({ onlineEditType: 'Pending', state: 'unchanged' }),
    ]);
  });

  it('retains the actual revision on parser diagnostics without duplicating another side', async () => {
    const path = `${root}/Tags/OverBudget.xml`;
    const old = source({ [path]: '<Tag Name="OverBudget" DataType="DINT"><Data>' + '<X/>'.repeat(300_001) + '</Data></Tag>' });
    const current = source({ [path]: '<Tag Name="OverBudget" DataType="DINT"/>' });
    const review = await prepare(present(old.input), present(current.input), [file(path)]);
    const failures = review.subjects[0].diagnostics.filter(issue => issue.code === 'XML_NODE_LIMIT_EXCEEDED');
    expect(failures).toHaveLength(1);
    expect(failures[0]).toMatchObject({ revision: 'previous', path });
    expect(current.reads).not.toContain(path);
  });

  it('retains separate physical occurrences when declarations have no logical name', async () => {
    const first = `${root}/Tags/First.xml`, second = `${root}/Tags/Second.xml`;
    const old = source({ [first]: '<Tag DataType="DINT"/>', [second]: '<Tag DataType="DINT"/>' });
    const current = source({ [first]: old.files[first], [second]: old.files[second] });
    const review = await prepare(present(old.input), present(current.input), []);
    const entries = review.current.items.filter(item => item.kind === 'file' && [first, second].includes(item.path));
    expect(entries.map(item => item.path)).toEqual([first, second]);
    expect(new Set(entries.map(item => item.id)).size).toBe(2);
    const detail = await review.resolve(entries[0].id);
    expect(detail.state).toBe('unavailable');
    expect(detail.entries.every(entry => entry.changeKind === undefined)).toBe(true);
    expect(detail.diagnostics).toContainEqual(expect.objectContaining({ code: 'UNAVAILABLE_PREVIEW_ENTITY_IDENTITY', path: first }));
  });

  it('keeps supported tag fields and per-side notices when their UDT definition is unavailable', async () => {
    const tag = (description: string) => `<Tag Name="TIMER_Heartbeat" TagType="Base" DataType="UnavailableUDT"><Description>${description}</Description></Tag>`;
    const old = source({ [timerPath]: tag('Before') }), current = source({ [timerPath]: tag('After') });
    const review = await prepare(present(old.input), present(current.input));
    const detail = await review.resolve(review.subjects[0].id);
    expect(detail.state).toBe('changed');
    for (const value of [detail.entries[0].previous, detail.entries[0].current]) {
      expect(value?.declaration?.model).toMatchObject({ kind: 'tag', value: { dataType: 'UnavailableUDT' } });
      expect(value?.declaration?.diagnostics).toContainEqual(expect.objectContaining({ code: 'PREVIEW_MISSING_TYPE_DEFINITION', path: timerPath, message: expect.stringContaining('UnavailableUDT') }));
    }
  });

  it('marks only the selected AOI definition for a verified parameter-order edit without loading other values', async () => {
    const parameter = (name: string) => `<Parameter Name="${name}" DataType="DINT" Usage="Input"><DefaultData Format="L5K"><![CDATA[42]]></DefaultData></Parameter>`;
    const owner = (names: string[]) => `<AddOnInstructionDefinition Name="A"><Parameters>${names.map(parameter).join('')}</Parameters><LocalTags/><Routines/></AddOnInstructionDefinition>`;
    const unrelatedPath = `${root}/Tags/Unrelated.xml`;
    const old = source({ [aoiPath]: owner(['Zulu', 'Alpha']), [unrelatedPath]: '<Tag Name="Unrelated" DataType="DINT"><Data>unrelated payload</Data></Tag>' });
    const current = source({ [aoiPath]: owner(['Alpha', 'Zulu']), [unrelatedPath]: old.files[unrelatedPath] });
    old.heavy.add(unrelatedPath); current.heavy.add(unrelatedPath);
    const reads: string[] = [];
    for (const input of [old.input, current.input]) {
      const read = input.readXmlDeclaration!;
      input.readXmlDeclaration = async (...args) => { reads.push(args[2]); return read(...args); };
    }
    const review = await prepare(present(old.input), present(current.input), [file(aoiPath)]);
    expect(review.subjects[0].state).toBe('changed');
    const selected = review.current.items.find(item => item.kind === 'aoi')!;
    reads.length = 0;
    const detail = await review.resolve(selected.id);
    expect(detail.state).toBe('changed');
    expect(detail.entries).toHaveLength(1);
    expect(detail.entries[0].changes).toEqual([{ property: 'parameterOrder', oldValue: ['Zulu', 'Alpha'], newValue: ['Alpha', 'Zulu'] }]);
    expect(detail.entries[0].changeKind).toBe('modified');
    expect(reads).toEqual([]);
    for (const item of review.current.items.filter(item => item.kind === 'parameter')) {
      const parameterDetail = await review.resolve(item.id);
      expect(parameterDetail.entries).toHaveLength(1);
      expect(parameterDetail.entries[0].changes).toEqual([]);
      expect(parameterDetail.entries[0].changeKind).toBeUndefined();
    }
    expect(old.reads).not.toContain(unrelatedPath); expect(current.reads).not.toContain(unrelatedPath);
    review.dispose();
  });

  it.each(['previous', 'current'] as const)('does not infer AOI parameter order from incomplete or ambiguous %s headers', async side => {
    const parameter = (name?: string) => `<Parameter${name === undefined ? '' : ` Name="${name}"`} DataType="DINT" Usage="Input"/>`;
    const owner = (parameters: string) => `<AddOnInstructionDefinition Name="A"><Parameters>${parameters}</Parameters><LocalTags/><Routines/></AddOnInstructionDefinition>`;
    const before = parameter('Zulu') + parameter('Alpha'), after = parameter('Alpha') + parameter('Zulu');
    const controls = [
      { name: 'duplicate name', parameters: (side === 'previous' ? before : after) + parameter('Zulu') },
      { name: 'missing name', parameters: (side === 'previous' ? before : after) + parameter() },
      { name: 'unavailable headers', parameters: '<EncodedData/>' },
      { name: 'different named set', parameters: parameter('Alpha') + parameter('Other') },
    ];
    for (const control of controls) {
      const old = source({ [aoiPath]: owner(side === 'previous' ? control.parameters : before) });
      const current = source({ [aoiPath]: owner(side === 'current' ? control.parameters : after) });
      const review = await prepare(present(old.input), present(current.input), [file(aoiPath)]);
      const selected = review.current.items.find(item => item.kind === 'aoi')!;
      const detail = await review.resolve(selected.id);
      expect(detail.entries, control.name).toHaveLength(1);
      expect(detail.entries[0].changes, control.name).toEqual([]);
      expect(detail.entries[0].changeKind, control.name).toBeUndefined();
      review.dispose();
    }
  });

  it('keeps AOI parameter-order evidence within the exact indexed owner', async () => {
    const otherPath = `${root}/AddOnInstructionDefinitions/B/B.xml`;
    const owner = (name: string, names: string[]) => `<AddOnInstructionDefinition Name="${name}"><Parameters>${names
      .map(name => `<Parameter Name="${name}" DataType="DINT" Usage="Input"/>`).join('')}</Parameters><LocalTags/><Routines/></AddOnInstructionDefinition>`;
    const old = source({ [aoiPath]: owner('A', ['Alpha', 'Zulu']), [otherPath]: owner('B', ['Zulu', 'Alpha']) });
    const current = source({ [aoiPath]: old.files[aoiPath], [otherPath]: owner('B', ['Alpha', 'Zulu']) });
    const review = await prepare(present(old.input), present(current.input), [file(aoiPath), file(otherPath)]);
    expect(review.subjects.map(subject => subject.state)).toEqual(['unchanged', 'changed']);
    const selected = review.current.items.find(item => item.kind === 'aoi' && item.path === aoiPath)!;
    expect((await review.resolve(selected.id)).entries[0].changes).toEqual([]);
    review.dispose();
  });

  it.each([
    { label: 'equal duplicate-name', previousNames: ['Zulu', 'Alpha', 'Zulu'], currentNames: ['Alpha', 'Zulu', 'Zulu'] },
    { label: 'case-variant duplicate-name', previousNames: ['Command', 'command'], currentNames: ['command', 'Command'] },
  ])('does not establish parameter order from $label sets in both revisions', async ({ previousNames, currentNames }) => {
    const owner = (names: string[]) => `<AddOnInstructionDefinition Name="A"><Parameters>${names
      .map(name => `<Parameter Name="${name}" DataType="DINT" Usage="Input"/>`).join('')}</Parameters><LocalTags/><Routines/></AddOnInstructionDefinition>`;
    const old = source({ [aoiPath]: owner(previousNames) });
    const current = source({ [aoiPath]: owner(currentNames) });
    const review = await prepare(present(old.input), present(current.input), [file(aoiPath)]);
    const selected = review.current.items.find(item => item.kind === 'aoi')!;
    const detail = await review.resolve(selected.id);
    expect(detail.entries[0].changes).toEqual([]);
    expect(detail.entries[0].changeKind).toBeUndefined();
    expect(review.subjects[0].state).toBe('unavailable');
    review.dispose();
  });
});

describe('bounded selected datatype member comparison', () => {
  const path = `${root}/DataTypes/Recipe.xml`;
  const member = (name: string, description: string) => `<Member Name="${name}" DataType="DINT" Dimension="0"><Description>${description}</Description></Member>`;
  const definition = (members: string) => `<DataType Name="Recipe" Family="NoFamily" Class="User"><Members>${members}</Members></DataType>`;
  const envelope = (xml: string) => `<RSLogix5000Content TargetType="Controller" TargetName="C" SoftwareRevision="34.01"><Controller Name="C"><DataTypes>${xml}</DataTypes></Controller></RSLogix5000Content>`;
  const unchanged = member('Sibling', 'Unchanged sibling');
  const compare = (previous: string, current: string) => prepare(present(source({ [path]: previous }).input),
    present(source({ [path]: current }).input), [file(path)]);

  it('reports only Recipe.Count beside its unchanged sibling through the existing L5X comparator', async () => {
    const before = definition(member('Count', 'Previous Count') + unchanged);
    const after = definition(member('Count', 'Current Count') + unchanged);
    const review = await compare(before, after);
    try {
      expect(review.subjects[0].state).toBe('changed');
      const entry = (await review.resolve(review.subjects[0].id)).entries[0];
      expect(entry.changeKind).toBe('modified');
      expect(entry.changes).toEqual([]);
      expect(entry.dataTypeDiff?.memberDiffs).toMatchObject([{ name: 'Count', kind: 'modified',
        propertyChanges: [{ property: 'description', oldValue: 'Previous Count', newValue: 'Current Count' }] }]);
      expect(entry.dataTypeDiff?.memberDiffs).toHaveLength(1);
      const l5x = api.diffDocuments({ state: 'present', source: envelope(before) }, { state: 'present', source: envelope(after) });
      expect(l5x.coverage.typed).toBe('available');
      expect(l5x.typed?.dataTypes).toHaveLength(1);
      const memberChanges = (diff: typeof entry.dataTypeDiff) => diff?.memberDiffs.map(({ name, kind, propertyChanges }) => ({ name, kind, propertyChanges }));
      expect(memberChanges(entry.dataTypeDiff)).toEqual(memberChanges(l5x.typed?.dataTypes[0]));
      expect(entry.changes).toEqual(l5x.typed?.dataTypes[0].propertyChanges ?? []);
      expect(entry.dataTypeDiff?.oldDataType).toBe(entry.previous?.declaration?.model?.value);
      expect(entry.dataTypeDiff?.newDataType).toBe(entry.current?.declaration?.model?.value);
      expect(entry.dataTypeDiff?.oldDataType?.members).toHaveLength(2);
      expect(entry.dataTypeDiff?.newDataType?.members).toHaveLength(2);
      expect(JSON.stringify(review.subjects)).not.toMatch(/memberDiffs|dataTypeDiff|Previous Count|Current Count/);
    } finally { review.dispose(); }
  });

  it('reports only memberOrder for a verified order-only edit', async () => {
    const count = member('Count', 'Unchanged Count');
    const before = definition(count + unchanged), after = definition(unchanged + count);
    const review = await compare(before, after);
    try {
      const detail = await review.resolve(review.subjects[0].id), entry = detail.entries[0];
      expect(detail.state).toBe('changed');
      expect(entry.changeKind).toBe('modified');
      expect(entry.changes).toEqual([{ property: 'memberOrder', oldValue: ['Count', 'Sibling'], newValue: ['Sibling', 'Count'] }]);
      expect(entry.dataTypeDiff?.memberDiffs).toEqual([]);
      const l5x = api.diffDocuments({ state: 'present', source: envelope(before) }, { state: 'present', source: envelope(after) });
      expect(l5x.coverage.typed).toBe('available');
      expect(entry.changes).toEqual(l5x.typed?.dataTypes[0].propertyChanges);
      expect(entry.dataTypeDiff?.memberDiffs).toEqual(l5x.typed?.dataTypes[0].memberDiffs);
    } finally { review.dispose(); }
  });

  it.each(['added', 'removed'] as const)('retains only the applicable member revision for an %s Count', async kind => {
    const count = member('Count', 'Count declaration');
    const review = await compare(definition((kind === 'removed' ? count : '') + unchanged),
      definition((kind === 'added' ? count : '') + unchanged));
    try {
      const entry = (await review.resolve(review.subjects[0].id)).entries[0];
      expect(entry.changeKind).toBe('modified');
      expect(entry.changes).toEqual([]);
      expect(entry.dataTypeDiff?.memberDiffs).toHaveLength(1);
      const change = entry.dataTypeDiff!.memberDiffs[0];
      expect(change).toMatchObject({ name: 'Count', kind });
      expect(change[kind === 'added' ? 'oldMember' : 'newMember']).toBeUndefined();
      expect(change[kind === 'added' ? 'newMember' : 'oldMember']).toMatchObject({ name: 'Count', description: 'Count declaration' });
      expect(entry.dataTypeDiff?.propertyChanges).toBeUndefined();
    } finally { review.dispose(); }
  });

  it('keeps ambiguous same-named members unavailable without inventing value or order edits', async () => {
    const review = await compare(definition(member('Count', 'Old one') + member('Count', 'Old two') + unchanged),
      definition(member('Count', 'New one') + member('Count', 'New two') + unchanged));
    try {
      const detail = await review.resolve(review.subjects[0].id), entry = detail.entries[0];
      expect(detail.state).toBe('unavailable');
      expect(entry.changeKind).toBeUndefined();
      expect(entry.changes).toEqual([]);
      expect(entry.dataTypeDiff).toBeUndefined();
      expect(entry.previous?.declaration?.model).toMatchObject({ kind: 'dataType', value: { members: [
        { name: 'Count', description: 'Old one' }, { name: 'Count', description: 'Old two' }, { name: 'Sibling' },
      ] } });
      expect(detail.diagnostics).toContainEqual(expect.objectContaining({ code: 'UNAVAILABLE_PREVIEW_COMPARISON' }));
    } finally { review.dispose(); }
  });
});

describe('bounded comparison resource limits', () => {
  type Limits = NonNullable<Parameters<typeof api.prepareBoundedPreviewComparison>[0]['resourceLimits']>;
  const program = { [programPath]: '<Program Name="P"><Tags/><Routines/></Program>' };
  const bytesOnly = ({ entries, readBytes }: VerifiedExplodedPreviewSource): VerifiedExplodedPreviewSource => ({ entries, readBytes });
  const compare = async (previous: VerifiedExplodedPreviewSource, current: VerifiedExplodedPreviewSource, path = timerPath, resourceLimits?: Limits) => {
    const review = await api.prepareBoundedPreviewComparison({ identity: 'limits', previous: present(previous), current: present(current),
      files: [file(path)], ...(resourceLimits ? { resourceLimits } : {}) });
    review.dispose();
    return review;
  };
  const codes = (review: Awaited<ReturnType<typeof compare>>) => review.subjects[0].diagnostics.map(issue => issue.code);

  it.each(['projected', 'complete'] as const)('compares one tag in a project above 10 MiB from %s reads', async reads => {
    const text = 'x'.repeat(4 * 1024 * 1024);
    const large = Object.fromEntries(['A', 'B', 'C'].flatMap(name => [
      [`${root}/Tags/${name}.xml`, `<Tag Name="${name}" DataType="DINT"><Description>${text}</Description></Tag>`],
      [`${root}/DataTypes/${name}.xml`, `<DataType Name="${name}" Family="NoFamily" Class="User"><Description>${text}</Description><Members/></DataType>`],
    ]));
    const adapt = reads === 'complete' ? bytesOnly : (input: VerifiedExplodedPreviewSource) => input;
    const review = await compare(adapt(source(large).input), adapt(source({ ...large, [timerPath]: timer(200) }).input));
    expect(review.previous.diagnostics).toEqual([]);
    expect(review.subjects[0].state).toBe('changed');
  });

  it('refuses more than 2,048 files until the caller raises maxFiles', async () => {
    const tags = Object.fromEntries(Array.from({ length: 2048 }, (_, index) =>
      [`${root}/Tags/Tag_${index}.xml`, `<Tag Name="Tag_${index}" DataType="DINT"/>`]));
    const old = source(tags).input, current = source({ ...tags, [timerPath]: timer(200) }).input;
    const refused = await compare(old, current);
    expect(refused.current).toMatchObject({ state: 'unavailable', diagnostics: [{ code: 'PREVIEW_FILE_LIMIT_EXCEEDED', message: 'The preview exceeds the 2048 file limit.' }] });
    expect(refused.subjects[0].state).toBe('unavailable');
    expect((await compare(old, current, timerPath, { maxFiles: 3000 })).subjects[0].state).toBe('changed');
  });

  it('compares a ladder routine of 1,000 rungs with the default limits', async () => {
    const routine = (last: string) => `<Routine Name="Logic" Type="RLL"><RLLContent>${Array.from({ length: 1000 }, (_, rung) =>
      `<Rung Number="${rung}" Type="N"><Text><![CDATA[XIC(Start_${rung})[XIC(Run_${rung}),XIO(Stop_${rung})]MOV(Speed_${rung},Out_${rung})OTE(${rung === 999 ? last : `Lamp_${rung}`});]]></Text></Rung>`).join('')}</RLLContent></Routine>`;
    const review = await compare(source({ ...program, [routinePath]: routine('Before') }).input, source({ ...program, [routinePath]: routine('After') }).input, routinePath);
    expect(review.subjects[0].state).toBe('changed');
  }, 30_000);

  it('refuses a routine of 600,003 ladder tokens and keeps the other change', async () => {
    const large = { ...program, [routinePath]: `<Routine Name="Logic" Type="RLL"><RLLContent><Rung Number="0" Type="N"><Text>${'NOP()'.repeat(200_001)};</Text></Rung></RLLContent></Routine>` };
    const review = await prepare(present(source(large).input), present(source({ ...large, [routinePath]: large[routinePath].replace('NOP()', 'NOP()NOP()'), [timerPath]: timer(200) }).input),
      [file(routinePath), file()]);
    expect(review.subjects.map(subject => subject.state)).toEqual(['unavailable', 'changed']);
    expect(codes(review)).toContain('PREVIEW_TEXT_LIMIT_EXCEEDED');
    review.dispose();
  });

  it('shares maxXmlNodes across both sides and names the configured limit', async () => {
    const path = `${root}/Tags/Wide.xml`;
    const wide = (value: number) => `<Tag Name="Wide" TagType="Base" DataType="Wide"><Data Format="Decorated"><Structure DataType="Wide">${Array.from({ length: 50 }, (_, index) =>
      `<DataValueMember Name="M${index}" DataType="DINT" Radix="Decimal" Value="${value}"/>`).join('')}</Structure></Data></Tag>`;
    const old = source({ [path]: wide(1) }).input, current = source({ [path]: wide(2) }).input;
    const refused = await compare(old, current, path, { maxXmlNodes: 80 });
    expect(refused.subjects[0].diagnostics).toContainEqual(expect.objectContaining({
      code: 'XML_NODE_LIMIT_EXCEEDED', path, message: expect.stringContaining('shared limit of 80 XML elements') }));
    expect((await compare(old, current, path, { maxXmlNodes: 200 })).subjects[0].state).toBe('changed');
  });

  it('compares a Structured Text routine that has more diagnostics than one function call can take', async () => {
    const lines = Array.from({ length: 130_000 }, (_, line) => `x${line}:=1;`).join('\n');
    const files = { ...program, [routinePath]: '<Routine Name="Logic" Type="ST"><STContent/></Routine>' };
    const review = await compare(source(files).input, source({ ...files, [stPath]: lines }).input, stPath);
    expect(codes(review)).toContain('UNRESOLVED_PREVIEW_REFERENCE');
    expect(codes(review)).not.toContain('UNAVAILABLE_PREVIEW_COMPARISON');
  }, 30_000);

  it('loads a tag of 92,400 elements with the default limits', async () => {
    const path = `${root}/Tags/Large.xml`;
    const members = Array.from({ length: 20 }, (_, index) => `<DataValueMember Name="M${index}" DataType="DINT" Value="0"/>`).join('');
    const large = `<Tag Name="Large" TagType="Base" DataType="Item" Dimensions="4200"><Data Format="Decorated"><Array DataType="Item" Dimensions="4200">${Array.from({ length: 4200 }, (_, index) =>
      `<Element Index="[${index}]"><Structure DataType="Item">${members}</Structure></Element>`).join('')}</Array></Data></Tag>`;
    const old = source().input, current = source({ [path]: large }).input;
    expect((await compare(old, current, path)).subjects[0].state).toBe('changed');
  }, 30_000);

  it('applies maxSourceBytes to each side of a change', async () => {
    const path = `${root}/Tags/Text.xml`;
    const tag = (text: string) => `<Tag Name="Text" DataType="DINT"><Description>${text.repeat(1000)}</Description></Tag>`;
    const old = source({ [path]: tag('a') }).input, current = source({ [path]: tag('b') }).input;
    expect((await compare(old, current, path, { maxSourceBytes: 1500 })).subjects[0].state).toBe('changed');
    const refused = await compare(old, current, path, { maxSourceBytes: 900 });
    expect(refused.previous.state).toBe('present');
    expect(codes(refused)).toContain('SOURCE_BYTE_LIMIT_EXCEEDED');
  });

  it.each([{ maxFiles: -1 }, { maxFiles: NaN }, { maxXmlNodes: 1.5 }, { maxSourceBytes: NaN }] as const)('reports the invalid limit %o', async limits => {
    const review = await compare(source().input, source({ [timerPath]: timer(200) }).input, timerPath, limits);
    expect(review.subjects[0].state).toBe('unavailable');
    expect(codes(review)).toContain('INVALID_PREVIEW_LIMIT');
  });
});
