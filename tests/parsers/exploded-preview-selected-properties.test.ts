import { describe, expect, it } from 'vitest';
import { indexExplodedPreview, loadExplodedPreviewProperties } from '../../src';
import { encode, fixture, root } from './selected-declaration-fixtures';
import { indexedProperties, propertyPreview } from './selected-property-fixtures';

const header = (value: Record<string, unknown>) => Object.fromEntries(Object.entries(value).filter(([name]) => !['tags', 'localTags', 'parameters', 'routines', 'dataTypes', 'dataTypeCatalog', 'programs', 'aois', 'modules', 'tasks', 'trends', 'quickWatchLists'].includes(name)));
const selected = (index: { propertyEntries?: readonly { kind: string; name: string; sourcePath: string }[] }, kind: string, name?: string) => index.propertyEntries?.find(entry => entry.kind === kind && (!name || entry.name === name));

describe('selected exploded-preview project properties', () => {
  it('indexes all five property families, including modules without generated tags', async () => {
    const input = await indexedProperties(fixture('task-scheduling-v35'), {
      [`${root}/Modules/Bare.xml`]: '<Module Name="Bare" CatalogNumber="1756-IB16"/>',
      [`${root}/AddOnInstructionDefinitions/A/A.xml`]: '<AddOnInstructionDefinition Name="A" Class="Standard"/>',
    });
    expect(input.index.propertyEntries).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: 'controller', name: 'TaskFixtureV35', sourcePath: `${root}/RSLogix5000Content.xml` }),
      expect.objectContaining({ kind: 'program', name: 'MainProgram', attributes: expect.objectContaining({ ExecutingTaskName: 'MainTask' }) }),
      expect.objectContaining({ kind: 'task', name: 'PeriodicTask' }),
      expect.objectContaining({ kind: 'module', name: 'Bare' }),
      expect.objectContaining({ kind: 'aoi', name: 'A' }),
    ]));
    expect(input.reads).toEqual([]);
  });

  it.each([33, 34, 35])('loads existing controller properties in v%i without a complete controller model', async version => {
    const input = await indexedProperties(fixture(`controller-rll-v${version}`));
    const entry = selected(input.index, 'controller');
    const result = await loadExplodedPreviewProperties(input.source, input.index, entry!);
    expect(result.model).toEqual({ kind: 'controller', value: header(input.expected as unknown as Record<string, unknown>) });
    expect(result.entry).toBe(entry);
    expect(result.sourcePath).toBe(`${root}/RSLogix5000Content.xml`);
    expect(result.model?.value).not.toHaveProperty('programs');
    expect(input.reads).toEqual([]);
    expect(input.projections).toEqual([{ path: result.sourcePath, kind: 'controller', maxBytes: 8 * 1024 * 1024 }]);
  });

  it.each([33, 34, 35])('loads existing program definition headers in v%i without declarations or routines', async version => {
    const input = await indexedProperties(fixture(`program-parameters-v${version}`));
    const program = input.expected.programs[0];
    const result = await loadExplodedPreviewProperties(input.source, input.index, selected(input.index, 'program', program.name)!);
    expect(result.model).toEqual({ kind: 'program', value: header(program as unknown as Record<string, unknown>) });
    expect(result.model?.value).not.toHaveProperty('parameters');
    expect(result.model?.value).not.toHaveProperty('routines');
    expect(input.reads).toEqual([]);
    expect(input.projections).toHaveLength(1);
  });

  it.each([17, 33, 34, 35])('loads existing AOI definition documentation and flags in v%i without defaults', async version => {
    const input = await indexedProperties(fixture(version === 17 ? 'aoi-defaults-v17' : `aoi-v${version}`));
    const aoi = input.expected.aois[0];
    const result = await loadExplodedPreviewProperties(input.source, input.index, selected(input.index, 'aoi', aoi.name)!);
    expect(result.model).toEqual({ kind: 'aoi', value: header(aoi as unknown as Record<string, unknown>) });
    expect(result.model?.value).not.toHaveProperty('parameters');
    expect(result.model?.value).not.toHaveProperty('localTags');
    expect(input.reads).toEqual([]);
    expect(input.projections).toHaveLength(1);
  });

  it.each([33, 34, 35])('retains task event settings, optional fields, and ordered schedules in v%i', async version => {
    const input = await indexedProperties(fixture(`task-scheduling-v${version}`));
    for (const task of input.expected.tasks) {
      input.projections.length = 0;
      const result = await loadExplodedPreviewProperties(input.source, input.index, selected(input.index, 'task', task.name)!);
      expect(result.model).toEqual({ kind: 'task', value: task });
      expect(result.assignmentContext?.available).toBe(true);
      expect(result.diagnostics).not.toContainEqual(expect.objectContaining({ code: 'INCONSISTENT_TASK_ASSIGNMENT' }));
      expect(input.projections).toHaveLength(1);
      expect(input.reads).toEqual([]);
    }
  });

  it.each([33, 34, 35])('retains existing module configuration, ports, and connection headers in v%i', async version => {
    const input = await indexedProperties(fixture(`module-v${version}`));
    const moduleEntries = input.index.propertyEntries?.filter(entry => entry.kind === 'module') ?? [];
    for (const module of input.expected.modules) {
      const entry = selected(input.index, 'module', module.name)!;
      const result = await loadExplodedPreviewProperties(input.source, input.index, entry);
      expect(result.model).toEqual({ kind: 'module', value: { ...module, id: moduleEntries.indexOf(entry) } });
      expect(result.sourcePath).toBe(`${root}/Modules/${module.name}.xml`);
      expect(input.reads).toEqual([]);
    }
  });

  it('uses one bounded property projection despite unrelated declaration and module value bodies', async () => {
    const body = 'unrelated value '.repeat(100000);
    const input = await indexedProperties(fixture('task-scheduling-v35'), {
      [`${root}/Programs/MainProgram/MainProgram.xml`]: `<Program Name="MainProgram" ExecutingTaskName="MainTask"><Description><![CDATA[Only this header]]></Description><Tags><Tag Name="Other" DataType="DINT"><Data>${body}</Data></Tag></Tags></Program>`,
      [`${root}/Modules/Device.xml`]: `<Module Name="Device"><Description>Only module properties</Description><Communications><ConfigTag><Data>${body}</Data></ConfigTag><Connections><Connection Name="C"><InputTag DataType="AB:Input"><Data>${body}</Data></InputTag></Connection></Connections></Communications></Module>`,
    });
    for (const [kind, name] of [['program', 'MainProgram'], ['module', 'Device']] as const) {
      const result = await loadExplodedPreviewProperties(input.source, input.index, selected(input.index, kind, name)!);
      expect(result.model?.kind).toBe(kind);
      expect(JSON.stringify(result.model)).not.toContain('unrelated value');
    }
    expect(input.projections.map(item => item.kind)).toEqual(['program', 'module']);
    expect(input.reads).toEqual([]);
  });

  it('retains selected task/program assignment inconsistency notices from metadata context', async () => {
    const input = await indexedProperties(fixture('task-relationships-invalid-v35'));
    for (const [kind, name] of [['task', 'PrimaryTask'], ['program', 'WrongOwner']] as const) {
      const result = await loadExplodedPreviewProperties(input.source, input.index, selected(input.index, kind, name)!);
      expect(result.model?.kind).toBe(kind);
      expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'INCONSISTENT_TASK_ASSIGNMENT' }));
    }
    expect(input.reads).toEqual([]);
    expect(input.projections).toHaveLength(2);
  });

  it('keeps unavailable assignment metadata explicit without parsing another task body', async () => {
    const input = propertyPreview(fixture('task-scheduling-v35'));
    const metadata = input.source.readXmlMetadata!.bind(input.source);
    input.source.readXmlMetadata = (path, paths, maxBytes) => path.endsWith('/MainTask.xml') ? Promise.reject(new Error('Metadata unavailable')) : metadata(path, paths, maxBytes);
    const index = await indexExplodedPreview(input.source);
    input.reads.length = 0;
    const result = await loadExplodedPreviewProperties(input.source, index, selected(index, 'program', 'MainProgram')!);
    expect(result.model?.kind).toBe('program');
    expect(result.assignmentContext?.available).toBe(false);
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'UNAVAILABLE_PREVIEW_TASK_CONTEXT' }));
    expect(input.reads).toEqual([]);
    expect(input.projections).toHaveLength(1);
  });

  it.each(['controller', 'program', 'aoi'] as const)('keeps a missing actual %s Name unavailable instead of trusting a filename label', async kind => {
    const path = kind === 'controller' ? `${root}/RSLogix5000Content.xml`
      : `${root}/${kind === 'program' ? 'Programs' : 'AddOnInstructionDefinitions'}/Missing/Missing.xml`;
    const xml = kind === 'controller' ? '<RSLogix5000Content SoftwareRevision="35.00" TargetName="DisplayOnly"><Controller ProcessorType="1756-L85E"/></RSLogix5000Content>'
      : kind === 'program' ? '<Program Type="Normal"/>' : '<AddOnInstructionDefinition Class="Standard"/>';
    const input = await indexedProperties(fixture('task-scheduling-v35'), { [path]: xml });
    const entry = input.index.propertyEntries?.find(item => item.kind === kind && item.sourcePath === path);
    const result = await loadExplodedPreviewProperties(input.source, input.index, entry!);
    expect(result.model).toBeUndefined();
    expect(result.sourcePath).toBe(path);
    expect(result.diagnostics.length).toBeGreaterThan(0);
    expect(input.projections).toEqual([]);
    expect(input.reads).toEqual([]);
  });

  it('marks assignment context unavailable when a program owner has no actual Name', async () => {
    const input = await indexedProperties(fixture('task-scheduling-v35'), { [`${root}/Programs/Unknown/Unknown.xml`]: '<Program Type="Normal"/>' });
    const result = await loadExplodedPreviewProperties(input.source, input.index, selected(input.index, 'task', 'MainTask')!);
    expect(result.model?.kind).toBe('task');
    expect(result.assignmentContext?.available).toBe(false);
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'UNAVAILABLE_PREVIEW_TASK_CONTEXT' }));
    expect(input.projections).toHaveLength(1);
  });

  it('does not fall back to a complete original when the projection hook is missing', async () => {
    const input = await indexedProperties(fixture('aoi-v35'));
    delete input.source.readXmlProperties;
    const result = await loadExplodedPreviewProperties(input.source, input.index, selected(input.index, 'aoi')!);
    expect(result.model).toBeUndefined();
    expect(result.diagnostics.length).toBeGreaterThan(0);
    expect(input.reads).toEqual([]);
  });

  it.each(['malformed', 'wrong root', 'wrong name', 'duplicate', 'namespace', 'nested namespace', 'declarations', 'unknown schedule', 'protected', 'oversized', 'unreadable'])(
    'publishes no model for a %s property projection', async failure => {
      const input = await indexedProperties(fixture('task-scheduling-v35'));
      input.source.readXmlProperties = async () => {
        if (failure === 'unreadable') throw new Error('Unavailable property projection');
        if (failure === 'oversized') return new Uint8Array(8 * 1024 * 1024 + 1);
        if (failure === 'malformed') return encode('<Task>');
        if (failure === 'wrong root') return encode('<Program Name="MainTask"/>');
        const content = failure === 'duplicate' ? '<EventInfo/><EventInfo/>' : failure === 'declarations' ? '<Tags><Tag Name="Other" DataType="DINT"/></Tags>'
          : failure === 'unknown schedule' ? '<ScheduledPrograms><VendorProgram Name="MainProgram"/></ScheduledPrograms>'
            : failure === 'protected' ? '<EncodedData>opaque</EncodedData>' : failure === 'nested namespace' ? '<Description xmlns="urn:foreign">Hidden</Description>' : '';
        const opening = input.files[`${root}/Tasks/MainTask.xml`].match(/^<Task\b[^>]*>/)![0]
          .replace('Name="MainTask"', `Name="${failure === 'wrong name' ? 'Wrong' : 'MainTask'}"`)
          .replace(/>$/, `${failure === 'namespace' ? ' xmlns="urn:foreign"' : ''}>`);
        return encode(`${opening}${content}</Task>`);
      };
      const result = await loadExplodedPreviewProperties(input.source, input.index, selected(input.index, 'task', 'MainTask')!);
      expect(result.model).toBeUndefined();
      expect(result.diagnostics.length).toBeGreaterThan(0);
      expect(input.reads).toEqual([]);
    },
  );

  it('refuses unavailable indexes and unknown property selectors before reads', async () => {
    const input = await indexedProperties(fixture('task-scheduling-v35'));
    const entry = selected(input.index, 'task', 'MainTask')!;
    for (const index of [{ ...input.index, available: false }, { ...input.index, propertyEntries: [] }, { ...input.index, propertyEntries: undefined }]) {
      expect((await loadExplodedPreviewProperties(input.source, index, entry)).model).toBeUndefined();
    }
    expect(input.projections).toEqual([]);
    expect(input.reads).toEqual([]);
  });

  it('cancels a pending property projection without publishing a model', async () => {
    const input = await indexedProperties(fixture('task-scheduling-v35'));
    const controller = new AbortController();
    let started!: () => void;
    const pending = new Promise<void>(resolve => { started = resolve; });
    input.source.readXmlProperties = () => { started(); return new Promise(() => {}); };
    const result = loadExplodedPreviewProperties(input.source, input.index, selected(input.index, 'task')!, { signal: controller.signal });
    await pending;
    controller.abort();
    const cancelled = await result;
    expect(cancelled.model).toBeUndefined();
    expect(cancelled.diagnostics).toContainEqual(expect.objectContaining({ code: 'PARSE_CANCELLED' }));
  });

  it('honors XML depth and byte budgets without empty property models', async () => {
    for (const limits of [{ maxXmlDepth: 2 }, { maxSourceBytes: 16 }]) {
      const input = await indexedProperties(fixture('task-scheduling-v35'));
      const result = await loadExplodedPreviewProperties(input.source, input.index, selected(input.index, 'task')!, { resourceLimits: limits });
      expect(result.model).toBeUndefined();
      expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: expect.stringMatching(/LIMIT_EXCEEDED$/) }));
    }
  });
});
