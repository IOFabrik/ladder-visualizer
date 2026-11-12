import { closeSync, openSync, readFileSync, readdirSync, readSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as api from '../../src';

const root = 'RSLogix5000Content';
const options = `${root}/export-options.yaml`;
const skeleton = `${root}/RSLogix5000Content.xml`;
const dayOfWeek = new URL('../fixtures/exploded-preview/day-of-week/current.preview/', import.meta.url).pathname;
const verifiedOptions = readFileSync(join(dayOfWeek, options), 'utf8');

function recordingSource(files: Record<string, string>) {
  const entries = new Map(Object.entries({
    [options]: verifiedOptions,
    [skeleton]: '<RSLogix5000Content SoftwareRevision="34.01" TargetName="Project"><Controller ProcessorType="1756-L73"/></RSLogix5000Content>',
    ...files,
  })
    .map(([path, text]) => [path, new TextEncoder().encode(text)]));
  const reads: { path: string; offset: number; length: number }[] = [];
  return {
    reads,
    source: {
      entries: [...entries].map(([path, data]) => ({ path, sizeBytes: data.byteLength })),
      async readBytes(path: string, { offset, length }: { offset: number; length: number }) {
        reads.push({ path, offset, length });
        const bytes = entries.get(path)!;
        if (offset < 0 || offset + length > bytes.byteLength) throw new Error('out of bounds');
        return bytes.slice(offset, offset + length);
      },
    },
  };
}

function fixtureSource(directory: string) {
  const paths = readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile()).map(entry => join(entry.parentPath, entry.name));
  return {
    entries: paths.map(path => ({ path: relative(directory, path), sizeBytes: statSync(path).size })),
    async readBytes(path: string, { offset, length }: { offset: number; length: number }) {
      const fd = openSync(join(directory, path), 'r');
      try {
        const bytes = new Uint8Array(length);
        if (readSync(fd, bytes, 0, length, offset) !== length) throw new Error('short read');
        return bytes;
      } finally {
        closeSync(fd);
      }
    },
  };
}

describe('verified exploded preview Organizer index', () => {
  it.each([
    ['routine', `${root}/Programs/P/Routines/Other.xml`, (name: string) => `<Routine${name} Type="RLL"><RLLContent/></Routine>`],
    ['controller tag', `${root}/Tags/Other.xml`, (name: string) => `<Tag${name} DataType="DINT"><Data>${'UNRELATED_VALUE'.repeat(1000)}</Data></Tag>`],
    ['data type', `${root}/DataTypes/Other.xml`, (name: string) => `<DataType${name}><Members><Member Name="Field" DataType="DINT"/></Members></DataType>`],
    ['task', `${root}/Tasks/Other.xml`, (name: string) => `<Task${name} Type="PERIODIC" Rate="10"><ScheduledPrograms><ScheduledProgram Name="P"/></ScheduledPrograms></Task>`],
    ['module', `${root}/Modules/Other.xml`, (name: string) => `<Module${name} ParentModule="ENet"><Communications><Connections><Connection Name="C"><InputTag DataType="DINT"/></Connection></Connections></Communications></Module>`],
    ['detached program tag', `${root}/Programs/P/Tags/Other.xml`, (name: string) => `<Tag${name} DataType="DINT"/>`],
    ['inline program tag', `${root}/Programs/P/P.xml`, (name: string) => `<Program Name="P"><Tags><Tag${name} DataType="DINT"/></Tags></Program>`],
    ['program parameter', `${root}/Programs/P/P.xml`, (name: string) => `<Program Name="P"><Parameters><Parameter${name} DataType="DINT" Usage="Input"/></Parameters></Program>`],
    ['program local', `${root}/Programs/P/P.xml`, (name: string) => `<Program Name="P"><LocalTags><LocalTag${name} DataType="DINT"/></LocalTags></Program>`],
    ['AOI parameter', `${root}/AddOnInstructionDefinitions/A/A.xml`, (name: string) => `<AddOnInstructionDefinition Name="A"><Parameters><Parameter${name} DataType="DINT" Usage="Input"/></Parameters></AddOnInstructionDefinition>`],
    ['AOI local', `${root}/AddOnInstructionDefinitions/A/A.xml`, (name: string) => `<AddOnInstructionDefinition Name="A"><LocalTags><LocalTag${name} DataType="DINT"/></LocalTags></AddOnInstructionDefinition>`],
  ] as const)('keeps unavailable %s identities explicit without blocking a known selected routine', async (_kind, path, xml) => {
    const healthyPath = `${root}/Programs/P/Routines/Healthy.xml`;
    for (const name of ['', ' Name=""', ' Name="   "']) {
      const text = xml(name);
      const { source, reads } = recordingSource({
        [`${root}/Programs/P/P.xml`]: '<Program Name="P"><Routines/></Program>',
        [healthyPath]: '<Routine Name="Healthy" Type="RLL"><RLLContent><Rung Type="N"><Text><![CDATA[NOP();]]></Text></Rung></RLLContent></Routine>',
        [path]: text,
      });
      const index = await api.indexExplodedPreview(source);
      expect(index.available).toBe(true);
      expect(index.controllerName).toBe('Project');
      expect(index.diagnostics.filter(issue => issue.code === 'UNAVAILABLE_PREVIEW_ENTITY_IDENTITY')).toEqual([
        expect.objectContaining({ path }),
      ]);
      expect(index.declarations.some(item => !item.name.trim())).toBe(false);
      expect(JSON.stringify(index)).not.toContain('UNRELATED_VALUE');
      if (path.includes('/Tags/') || path.includes('/DataTypes/')) {
        expect(reads.filter(read => read.path === path).every(read => read.offset === 0 && read.length <= 256)).toBe(true);
      }
      const original = await source.readBytes(path, { offset: 0, length: new TextEncoder().encode(text).length });
      expect(new TextDecoder().decode(original)).toBe(text);
      const selected = await api.loadExplodedPreviewRoutine(source, index, healthyPath);
      expect(selected.routine).toMatchObject({ name: 'Healthy', type: 'RLL' });
      expect(api.compareExplodedPreviewRoutines({ kind: 'loaded', result: selected }, { kind: 'loaded', result: selected })).toMatchObject({ available: true, routineDiffs: [] });
    }
  });

  it('reports anonymous inline declarations once per owning file', async () => {
    const path = `${root}/Programs/P/P.xml`;
    const { source } = recordingSource({ [path]: '<Program Name="P"><Tags><Tag DataType="DINT"/></Tags><Parameters><Parameter DataType="DINT"/><Parameter DataType="BOOL"/></Parameters><LocalTags><LocalTag DataType="DINT"/></LocalTags></Program>' });
    const index = await api.indexExplodedPreview(source);
    expect(index.available).toBe(true);
    expect(index.diagnostics.filter(issue => issue.code === 'UNAVAILABLE_PREVIEW_ENTITY_IDENTITY')).toEqual([expect.objectContaining({ path })]);
  });

  it('does not duplicate XML metadata errors as unavailable entity identities', async () => {
    const path = `${root}/Tasks/Bad.xml`;
    const { source } = recordingSource({ [path]: '<Task><ScheduledPrograms></Task>' });
    const index = await api.indexExplodedPreview(source);
    expect(index.diagnostics).toContainEqual(expect.objectContaining({ code: 'INVALID_PREVIEW_METADATA', path }));
    expect(index.diagnostics.filter(issue => issue.code === 'UNAVAILABLE_PREVIEW_ENTITY_IDENTITY')).toEqual([]);
  });

  it.each([
    ['ICP', 'Local', '2'], ['ICP', 'remote_enbt', '13'], ['Compact', 'Local', '3'],
  ])('uses the %s chassis address under %s without changing the schema owner', async (type, parent, slot) => {
    const module = `${root}/Modules/Physical.xml`;
    const { source } = recordingSource({ [module]: `<Module Name="PhysicalName" ParentModule="${parent}"><Communications><Connections><Connection Name="Standard"><InputTag DataType="AB:Input:I:0"/><OutputTag Suffix="Command" DataType="AB:Output:O:0"/></Connection></Connections></Communications><Ports><Port Type="${type}" Address="${slot}" Upstream="true"/></Ports></Module>` });
    const index = await api.indexExplodedPreview(source);
    expect(index.diagnostics).toEqual([]);
    expect(index.declarations.map(item => item.name)).toEqual([`${parent}:${slot}:I`, `${parent}:${slot}:Command`]);
    expect(index.declarations.every(item => item.sourcePath === module && item.moduleTag?.moduleName === 'PhysicalName')).toBe(true);
    expect(index.declarations.map(item => item.attributes.Name)).toEqual([`${parent}:${slot}:I`, `${parent}:${slot}:Command`]);
  });

  it('keeps network module names and downstream chassis ports out of the prefix', async () => {
    const module = `${root}/Modules/Drive.xml`;
    const { source } = recordingSource({ [module]: '<Module Name="Drive" ParentModule="ENet"><Ports><Port Type="ICP" Address="7" Upstream="false"/><Port Type="Ethernet" Address="10.0.0.1" Upstream="true"/></Ports><Communications><Connections><Connection Name="Standard"><InputTag DataType="AB:Drive:I:0"/></Connection></Connections></Communications></Module>' });
    const index = await api.indexExplodedPreview(source);
    expect(index.diagnostics).toEqual([]);
    expect(index.declarations.map(item => item.name)).toEqual(['Drive:I']);
  });

  it('reports ambiguous upstream chassis ports and leaves their declarations unresolved', async () => {
    const module = `${root}/Modules/Drive.xml`;
    const { source } = recordingSource({ [module]: '<Module Name="Drive" ParentModule="Local"><Ports><Port Type="ICP" Address="2" Upstream="true"/><Port Type="ICP" Address="3" Upstream="true"/></Ports><Communications><Connections><Connection Name="Standard"><InputTag DataType="AB:Drive:I:0"/></Connection></Connections></Communications></Module>' });
    const index = await api.indexExplodedPreview(source);
    expect(index.declarations).toEqual([]);
    expect(index.diagnostics).toContainEqual(expect.objectContaining({ code: 'AMBIGUOUS_PREVIEW_MODULE_ADDRESS', path: module }));
  });

  it('derives the chassis prefix from bounded metadata without reading original values', async () => {
    const module = `${root}/Modules/Drive.xml`;
    const { source, reads } = recordingSource({ [module]: '<Module Name="Drive"/>' });
    const index = await api.indexExplodedPreview({ ...source, async readXmlMetadata(path, selectedPaths) {
      expect(path).toBe(module);
      expect(selectedPaths).toContain('Ports/Port');
      return new TextEncoder().encode('<Module Name="Drive" ParentModule="Local"><Ports><Port Type="ICP" Address="2" Upstream="true"/></Ports><Communications><Connections><Connection Name="Standard"><InputTag DataType="AB:Drive:I:0"/></Connection></Connections></Communications></Module>');
    } });
    expect(index.declarations.map(item => item.name)).toEqual(['Local:2:I']);
    expect(reads.some(item => item.path === module)).toBe(false);
  });

  it('indexes module I/O declarations and explicit suffixes without retaining member values', async () => {
    const module = `${root}/Modules/physical.xml`;
    const { source } = recordingSource({ [module]: `<Module Name="Drive"><Communications>
      <ConfigTag Suffix="Config"><Data Format="Decorated"><Structure DataType="AB:Drive:C:0"/></Data></ConfigTag>
      <Connections><Connection Name="Standard" InputTagSuffix="Feedback" OutputTagSuffix="Command">
        <InputTag><Data Format="Decorated"><Structure DataType="AB:Drive:I:0"><DataValueMember Name="Secret" DataType="DINT" Value="456"/></Structure></Data></InputTag>
        <OutputTag Suffix="ActualCommand" DataType="AB:Drive:O:0"/>
      </Connection></Connections></Communications></Module>` });
    const index = await api.indexExplodedPreview(source);
    expect(index.diagnostics).toEqual([]);
    expect(index.declarations).toEqual([
      expect.objectContaining({ name: 'Drive:Config', dataType: 'AB:Drive:C:0', kind: 'tag', scope: 'controller', sourcePath: module, inline: true,
        moduleTag: { moduleName: 'Drive', direction: 'C', suffix: 'Config' } }),
      expect.objectContaining({ name: 'Drive:Feedback', dataType: 'AB:Drive:I:0', moduleTag: { moduleName: 'Drive', direction: 'I', suffix: 'Feedback', connectionName: 'Standard' } }),
      expect.objectContaining({ name: 'Drive:ActualCommand', dataType: 'AB:Drive:O:0', moduleTag: { moduleName: 'Drive', direction: 'O', suffix: 'ActualCommand', connectionName: 'Standard' } }),
    ]);
    expect(JSON.stringify(index.declarations)).not.toContain('Secret');
    expect(JSON.stringify(index.declarations)).not.toContain('456');
  });

  it('requests module root metadata while excluding I/O bodies from transport', async () => {
    const module = `${root}/Modules/Drive.xml`;
    const { source, reads } = recordingSource({ [module]: '<Module Name="Drive"><Communications><Connections><Connection Name="Standard"><InputTag><Data Format="Decorated"><Structure DataType="AB:Drive:I:0"><ArrayMember Name="Data" DataType="DINT" Dimensions="500000">' + '<Element Index="[0]" Value="987654321"/>'.repeat(10000) + '</ArrayMember></Structure></Data></InputTag></Connection></Connections></Communications></Module>' });
    const projections: string[] = [];
    const index = await api.indexExplodedPreview({ ...source, async readXmlMetadata(path, paths, maxBytes) {
      expect(path).toBe(module);
      expect(maxBytes).toBe(256 * 1024);
      expect(paths).toContain('Communications/Connections/Connection/InputTag/Data/Structure');
      expect(paths.some(path => path.includes('Member') || path.includes('Element'))).toBe(false);
      projections.push(path);
      return new TextEncoder().encode('<Module Name="Drive"><Communications><Connections><Connection Name="Standard"><InputTag><Data Format="Decorated"><Structure DataType="AB:Drive:I:0"/></Data></InputTag></Connection></Connections></Communications></Module>');
    } });
    expect(index.declarations).toEqual([expect.objectContaining({ name: 'Drive:I', dataType: 'AB:Drive:I:0' })]);
    expect(projections).toEqual([module]);
    expect(reads.some(read => read.path === module)).toBe(false);
  });

  it('keeps duplicate module tag names ambiguous rather than choosing a connection', async () => {
    const module = `${root}/Modules/Drive.xml`;
    const { source } = recordingSource({ [module]: '<Module Name="Drive"><Communications><Connections><Connection Name="One"><InputTag DataType="AB:One:I:0"/></Connection><Connection Name="Two"><InputTag DataType="AB:Two:I:0"/></Connection></Connections></Communications></Module>' });
    const index = await api.indexExplodedPreview(source);
    expect(index.declarations.filter(item => item.name === 'Drive:I')).toHaveLength(2);
    expect(index.diagnostics).toContainEqual(expect.objectContaining({ code: 'AMBIGUOUS_PREVIEW_MODULE_TAG', path: module }));
  });

  it('matches the shipped DayOfWeek fixture and retains its original paths', async () => {
    const index = await api.indexExplodedPreview(fixtureSource(dayOfWeek));
    expect(index.diagnostics).toEqual([]);
    expect(index).toMatchObject({ available: true, controllerName: 'DayOfWeekFixture', softwareRevision: '34.01', processorType: '1756-L73' });
    expect(index.tasks).toEqual([{
      name: 'MainTask', scheduledPrograms: ['MainProgram'], sourcePath: `${root}/Tasks/MainTask.xml`,
    }]);
    const routine = `${root}/Programs/MainProgram/Routines/Test_DOW.xml`;
    expect(index.programs).toMatchObject([{
      kind: 'program', name: 'MainProgram', routines: [{ id: routine, name: 'Test_DOW', type: 'RLL', sourcePath: routine }],
    }]);
    expect(index.unscheduledPrograms).toEqual([]);
    expect(index.declarations).toEqual(expect.arrayContaining([
      expect.objectContaining({ name: 'FixtureRecord', kind: 'dataType', scope: 'controller' }),
      expect.objectContaining({ name: 'Result', kind: 'tag', scope: 'program', dataType: 'BOOL',
        ownerPath: `${root}/Programs/MainProgram/MainProgram.xml`, sourcePath: `${root}/Programs/MainProgram/Tags/Result.xml` }),
      expect.objectContaining({ name: 'Test_CurrentDate', kind: 'tag', scope: 'controller' }),
    ]));
  });

  it('uses XML names, retains every routine type, and pairs same-owner ST files without reading bodies', async () => {
    const program = `${root}/Programs/physical`;
    const aoi = `${root}/AddOnInstructionDefinitions/Add`;
    const hugeTag = `${root}/Tags/opaque.xml`;
    const largeRoutine = `${program}/Routines/PhysicalLadder.xml`;
    const programSt = `${program}/Routines/Shared.xml`;
    const aoiSt = `${aoi}/Routines/Shared.xml`;
    const { source, reads } = recordingSource({
      [`${root}/Tasks/opaque.xml`]: '<Task Name="Cycle"><ScheduledPrograms><ScheduledProgram Name="Logic"/></ScheduledPrograms></Task>',
      [`${program}/unrelated-file-name.xml`]: '<Program Name="Logic"><LocalTags><LocalTag Name="Memory" DataType="BOOL"/></LocalTags></Program>',
      [`${root}/Programs/Other/Other.xml`]: '<Program Name="Other"/>',
      [`${aoi}/Add.xml`]: '<AddOnInstructionDefinition Name="Add"><Parameters><Parameter Name="Input" DataType="DINT" Usage="Input"/></Parameters></AddOnInstructionDefinition>',
      [largeRoutine]: '<Routine Name="Network" Type="RLL"><RLLContent>' + 'x'.repeat(512_000) + '</RLLContent></Routine>',
      [programSt]: '<Routine Name="Shared" Type="ST"/>',
      [programSt.replace(/xml$/, 'st')]: '',
      [aoiSt]: '<Routine Name="Shared" Type="ST"/>',
      [aoiSt.replace(/xml$/, 'st')]: 'Output := Input;',
      [`${program}/Routines/block.xml`]: '<Routine Name="Blocks" Type="FBD"/>',
      [`${program}/Routines/chart.xml`]: '<Routine Name="Chart" Type="SFC"/>',
      [hugeTag]: '<Tag Name="LargeValue" DataType="DINT" Dimensions="99999"><Data><![CDATA[' + '1,'.repeat(500_000) + ']]></Data></Tag>',
    });
    const index = await api.indexExplodedPreview(source);
    expect(index.diagnostics).toEqual([]);
    expect(index.tasks[0]).toMatchObject({ name: 'Cycle', scheduledPrograms: ['Logic'] });
    expect(index.unscheduledPrograms.map(owner => owner.name)).toEqual(['Other']);
    const logic = index.programs.find(owner => owner.name === 'Logic')!;
    expect(logic.routines).toEqual(expect.arrayContaining([
      { id: largeRoutine, name: 'Network', type: 'RLL', sourcePath: largeRoutine },
      { id: programSt, name: 'Shared', type: 'ST', sourcePath: programSt, structuredTextPath: programSt.replace(/xml$/, 'st'),
        structuredTextSources: [{ path: programSt.replace(/xml$/, 'st') }] },
      expect.objectContaining({ name: 'Blocks', type: 'FBD' }),
      expect.objectContaining({ name: 'Chart', type: 'SFC' }),
    ]));
    expect(index.aois[0].routines).toEqual([
      { id: aoiSt, name: 'Shared', type: 'ST', sourcePath: aoiSt, structuredTextPath: aoiSt.replace(/xml$/, 'st'),
        structuredTextSources: [{ path: aoiSt.replace(/xml$/, 'st') }] },
    ]);
    expect(index.declarations).toEqual(expect.arrayContaining([
      expect.objectContaining({ name: 'LargeValue', scope: 'controller', dataType: 'DINT', sourcePath: hugeTag,
        attributes: { Name: 'LargeValue', DataType: 'DINT', Dimensions: '99999' } }),
      expect.objectContaining({ name: 'Memory', kind: 'localTag', scope: 'program', sourcePath: logic.sourcePath }),
      expect.objectContaining({ name: 'Input', kind: 'parameter', scope: 'aoi', sourcePath: index.aois[0].sourcePath }),
    ]));
    for (const path of [hugeTag, largeRoutine]) {
      const read = reads.filter(entry => entry.path === path);
      expect(read.length).toBeGreaterThan(0);
      expect(read.reduce((total, entry) => total + entry.length, 0)).toBeLessThanOrEqual(1024);
    }
    expect(reads.some(entry => entry.path.endsWith('.st'))).toBe(false);
  });

  it('can request exactly the header bytes without transferring any detached tag values', async () => {
    const tag = `${root}/Tags/Tag.xml`;
    const prefix = '<Tag Name="Large" DataType="DINT">';
    const { source, reads } = recordingSource({
      [tag]: prefix + '<Data><![CDATA[' + '1,'.repeat(500_000) + ']]></Data></Tag>',
    });
    const headers: string[] = [];
    const index = await api.indexExplodedPreview({
      ...source,
      async readXmlHeader(path, maxBytes) {
        expect(path).toBe(tag);
        expect(maxBytes).toBeGreaterThanOrEqual(prefix.length);
        headers.push(path);
        return new TextEncoder().encode(prefix);
      },
    });
    expect(index.diagnostics).toEqual([]);
    expect(index.declarations).toEqual([expect.objectContaining({ name: 'Large', sourcePath: tag })]);
    expect(headers).toEqual([tag]);
    expect(reads.map(read => read.path)).toEqual([options, skeleton]);
    expect(index.controllerName).toBe('Project');
  });

  it.each([undefined, 'Pending', 'Original', ''])('pairs the %s ST edit variant without reading its body', async variant => {
    const owner = `${root}/Programs/P`;
    const routine = `${owner}/Routines/Logic.xml`;
    const sidecar = `${owner}/Routines/Logic${variant === undefined ? '' : '.' + variant}.st`;
    const { source, reads } = recordingSource({
      [`${owner}/P.xml`]: '<Program Name="P"/>',
      [routine]: `<Routine Name="Logic" Type="ST"><STContent${variant === undefined ? '' : ` OnlineEditType="${variant}"`}/></Routine>`,
      [sidecar]: '',
    });
    const index = await api.indexExplodedPreview(source);
    expect(index.diagnostics).toEqual([]);
    expect(index.programs[0].routines[0]).toMatchObject({
      structuredTextPath: sidecar,
      structuredTextSources: [{ path: sidecar, ...(variant === undefined ? {} : { onlineEditType: variant }) }],
    });
    expect(reads.some(read => read.path.endsWith('.st'))).toBe(false);
  });

  it('keeps multiple semantic ST sources in their owner when the descriptor filename differs', async () => {
    const program = `${root}/Programs/P`;
    const aoi = `${root}/AddOnInstructionDefinitions/A`;
    const original = `${program}/Routines/Logic.Original.st`;
    const pending = `${program}/Routines/Logic.PendingEdits.st`;
    const aoiSource = `${aoi}/Routines/Logic.st`;
    const { source, reads } = recordingSource({
      [`${program}/P.xml`]: '<Program Name="P"/>',
      [`${program}/Routines/Physical.xml`]: '<Routine Name="Logic" Type="ST"><STContent OnlineEditType="Original"/><STContent OnlineEditType="PendingEdits"/></Routine>',
      [original]: 'Count := 1;', [pending]: 'Count := 2;',
      [`${aoi}/A.xml`]: '<AddOnInstructionDefinition Name="A"/>',
      [`${aoi}/Routines/Logic.xml`]: '<Routine Name="Logic" Type="ST"><STContent/></Routine>',
      [aoiSource]: 'Count := 3;',
    });
    const index = await api.indexExplodedPreview(source);
    expect(index.diagnostics).toEqual([]);
    expect(index.programs[0].routines[0].structuredTextSources).toEqual([
      { path: original, onlineEditType: 'Original' }, { path: pending, onlineEditType: 'PendingEdits' },
    ]);
    expect(index.programs[0].routines[0].structuredTextPath).toBeUndefined();
    expect(index.aois[0].routines[0]).toMatchObject({ structuredTextPath: aoiSource, structuredTextSources: [{ path: aoiSource }] });
    expect(reads.some(read => read.path.endsWith('.st'))).toBe(false);
  });

  it('diagnoses duplicate semantic ST owners and duplicate edit variants', async () => {
    const owner = `${root}/Programs/P`;
    const ambiguous = `${owner}/Routines/Duplicate.Original.st`;
    const duplicate = `${owner}/Routines/Physical.st`;
    const { source } = recordingSource({
      [`${owner}/P.xml`]: '<Program Name="P"/>',
      [`${owner}/Routines/First.xml`]: '<Routine Name="Duplicate" Type="ST"/>',
      [`${owner}/Routines/Second.xml`]: '<Routine Name="Duplicate" Type="ST"/>',
      [ambiguous]: 'Count := 1;',
      [`${owner}/Routines/Physical.xml`]: '<Routine Name="Semantic" Type="ST"/>',
      [`${owner}/Routines/Semantic.st`]: 'Count := 2;', [duplicate]: 'Count := 3;',
    });
    const index = await api.indexExplodedPreview(source);
    expect(index.diagnostics).toEqual(expect.arrayContaining([
      expect.objectContaining({ code: 'AMBIGUOUS_PREVIEW_ST_ROUTINE', path: ambiguous }),
      expect.objectContaining({ code: 'AMBIGUOUS_PREVIEW_ST_SIDECAR' }),
    ]));
    for (const routine of index.programs[0].routines.filter(routine => routine.name === 'Duplicate')) {
      expect(routine.structuredTextSources).toBeUndefined();
    }
  });

  it('streams owner declarations before and after a large inline default', async () => {
    const owner = `${root}/AddOnInstructionDefinitions/PathAOI`;
    const descriptor = `${owner}/PathAOI.xml`;
    const { source, reads } = recordingSource({
      [descriptor]: '<AddOnInstructionDefinition Name="ActualAOI"><Parameters><Parameter Name="Input" DataType="DINT"/></Parameters>'
        + '<LocalTags><LocalTag Name="Before" DataType="BOOL"/><LocalTag Name="Huge" DataType="DINT"><Data><![CDATA['
        + '0,'.repeat(180_000) + ']]></Data></LocalTag><LocalTag Name="After" DataType="REAL"/></LocalTags></AddOnInstructionDefinition>',
      [`${owner}/Routines/Logic.xml`]: '<Routine Name="Logic" Type="RLL"/>',
    });
    const index = await api.indexExplodedPreview(source);
    expect(index.diagnostics).toEqual([]);
    expect(index.aois[0]).toMatchObject({ name: 'ActualAOI', sourcePath: descriptor });
    expect(index.declarations.map(declaration => [declaration.name, declaration.dataType])).toEqual([
      ['Input', 'DINT'], ['Before', 'BOOL'], ['Huge', 'DINT'], ['After', 'REAL'],
    ]);
    expect(reads.filter(read => read.path === descriptor).every(read => read.length <= 16 * 1024)).toBe(true);
  });

  it('indexes projected owner metadata without transferring inline defaults', async () => {
    const owner = `${root}/AddOnInstructionDefinitions/PathAOI`;
    const descriptor = `${owner}/PathAOI.xml`;
    const projection = '<AddOnInstructionDefinition Name="ActualAOI"><LocalTags><LocalTag Name="Before" DataType="BOOL"/>'
      + '<LocalTag Name="Huge" DataType="DINT"/><LocalTag Name="After" DataType="REAL"/></LocalTags></AddOnInstructionDefinition>';
    const { source, reads } = recordingSource({
      [descriptor]: projection.replace('<LocalTag Name="Huge" DataType="DINT"/>',
        '<LocalTag Name="Huge" DataType="DINT"><Data><![CDATA[' + '0,'.repeat(180_000) + ']]></Data></LocalTag>'),
      [`${owner}/Routines/Logic.xml`]: '<Routine Name="Logic" Type="RLL"/>',
    });
    const requests: { path: string; selectedPaths: readonly string[]; maxBytes: number }[] = [];
    const projectedSource = {
      ...source,
      async readXmlMetadata(path: string, selectedPaths: readonly string[], maxBytes: number) {
        requests.push({ path, selectedPaths, maxBytes });
        return new TextEncoder().encode(projection);
      },
    };
    const index = await api.indexExplodedPreview(projectedSource);
    expect(index.diagnostics).toEqual([]);
    expect(index.aois[0]).toMatchObject({ name: 'ActualAOI', sourcePath: descriptor });
    expect(index.declarations.map(declaration => declaration.name)).toEqual(['Before', 'Huge', 'After']);
    expect(requests).toEqual([{ path: descriptor,
      selectedPaths: ['Tags/Tag', 'Parameters/Parameter', 'LocalTags/LocalTag'], maxBytes: 256 * 1024 }]);
    expect(reads.some(read => read.path === descriptor)).toBe(false);
  });

  it.each([
    ['oversized', '<Program Name="' + 'x'.repeat(256 * 1024) + '"/>'],
    ['wrong root', '<Wrong/>'],
    ['document type', '<!DOCTYPE Program><Program Name="Program"/>'],
  ])('rejects %s metadata projections without falling back to body reads', async (_, projection) => {
    const descriptor = `${root}/Programs/Program/Program.xml`;
    const { source, reads } = recordingSource({ [descriptor]: '<Program Name="Program"/>' });
    const projectedSource = { ...source, async readXmlMetadata() { return new TextEncoder().encode(projection); } };
    const index = await api.indexExplodedPreview(projectedSource);
    expect(index.diagnostics).toContainEqual(expect.objectContaining({ code: 'INVALID_PREVIEW_METADATA', path: descriptor }));
    expect(reads.some(read => read.path === descriptor)).toBe(false);
  });

  it('reports an unusable layout before reading any routine header', async () => {
    const { source, reads } = recordingSource({
      [skeleton]: '<RSLogix5000Content><Unknown/></RSLogix5000Content>',
      [`${root}/Programs/Main/Routines/Run.xml`]: '<Routine Name="Run" Type="RLL"/>',
    });
    const index = await api.indexExplodedPreview(source);
    expect(index.available).toBe(false);
    expect(index.diagnostics).toContainEqual(expect.objectContaining({ code: 'MISSING_PREVIEW_CONTROLLER', path: skeleton }));
    expect(reads.map(read => read.path)).toEqual([options, skeleton]);
  });

  it('diagnoses an invalid metadata prefix and leaves a safe routine visible for Raw', async () => {
    const program = `${root}/Programs/Program`;
    const broken = `${program}/Routines/Broken.xml`;
    const { source } = recordingSource({
      [`${program}/Program.xml`]: '<Program Name="Program"/>',
      [broken]: '<!DOCTYPE Routine [<!ENTITY type "RLL">]><Routine Name="Wrong" Type="&type;"/>',
    });
    const index = await api.indexExplodedPreview(source);
    expect(index.diagnostics).toContainEqual(expect.objectContaining({ path: broken }));
    expect(index.programs[0].routines[0]).toMatchObject({ id: broken, name: 'Broken', sourcePath: broken });
  });
});

const samplesRoot = process.env.AB_SAMPLES_ROOT;
describe.runIf(!!samplesRoot)('pinned AB-samples Organizer parity', () => {
  for (const sample of ['Add_On_Instructions_Samples', 'SOE_Module_FIFOExtract', 'PLC5_status', 'Smart_Belt']) {
    it(`matches the eager verified tree for ${sample}`, async () => {
      const directory = join(samplesRoot!, 'ACD files', 'v34', `${sample}.preview`);
      const source = fixtureSource(directory);
      const index = await api.indexExplodedPreview(source);
      const eager = await api.openExplodedPreview({
        entries: source.entries,
        readBytes: path => source.readBytes(path, { offset: 0, length: source.entries.find(entry => entry.path === path)!.sizeBytes }),
      });
      expect(eager.parseResult.success, JSON.stringify(eager.diagnostics)).toBe(true);
      expect(index.diagnostics).toEqual([]);
      const resources = eager.parseResult.data!.resources;
      const controller = resources.find(resource => resource.kind === 'controller')!;
      expect(index.tasks.map(task => [task.name, task.scheduledPrograms]).sort()).toEqual(
        controller.data.tasks.map(task => [task.name, task.scheduledProgramNames]).sort(),
      );
      for (const [kind, owners] of [['program', index.programs], ['aoi', index.aois]] as const) {
        const expected = resources.filter(resource => resource.kind === kind);
        expect(owners.map(owner => owner.name).sort()).toEqual(expected.map(owner => owner.data.name).sort());
        for (const owner of owners) {
          const match = expected.find(resource => resource.data.name === owner.name)!;
          const routines = resources.filter(resource => resource.kind === 'routine' && resource.ownerId === match.id);
          expect(owner.routines.map(routine => [routine.name, routine.type]).sort()).toEqual(
            routines.map(routine => [routine.data.name, routine.data.type]).sort(),
          );
        }
      }
    });
  }
});
