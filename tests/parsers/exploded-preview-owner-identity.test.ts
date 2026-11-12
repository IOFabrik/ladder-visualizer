import { describe, expect, it } from 'vitest';
import { compareExplodedPreviewRoutines, indexExplodedPreview, loadExplodedPreviewRoutine } from '../../src';

const root = 'RSLogix5000Content';
const encode = (text: string) => new TextEncoder().encode(text);
type OwnerKind = 'program' | 'aoi';
const directory = (kind: OwnerKind, physical = 'P') => `${root}/${kind === 'program' ? 'Programs' : 'AddOnInstructionDefinitions'}/${physical}`;
const descriptor = (kind: OwnerKind, attributes: string, body = '<Routines/>') => `<${kind === 'program' ? 'Program' : 'AddOnInstructionDefinition'}${attributes}>${body}</${kind === 'program' ? 'Program' : 'AddOnInstructionDefinition'}>`;

function preview(kind: OwnerKind, attributes = ' Name="P"', { revision = '34.01', type = 'RLL', extras = {} }: {
  revision?: string; type?: string; extras?: Record<string, string>;
} = {}) {
  const ownerPath = `${directory(kind)}/P.xml`, routinePath = `${directory(kind)}/Routines/Logic.xml`;
  const body = type === 'ST' ? '<STContent><Line Number="0"><![CDATA[Start := Ready;]]></Line></STContent>'
    : type === 'FBD' ? '<FBDContent/>' : '<RLLContent><Rung Type="N"><Text><![CDATA[XIC(Start);]]></Text></Rung></RLLContent>';
  const files = new Map(Object.entries({
    [`${root}/export-options.yaml`]: 'schema_version: 2\nserialization_format: Xml\nxml_attribute_per_line: false\nomit_export_date: true\nunsafe_skip_dependency_check: false\n',
    [`${root}/${root}.xml`]: `<RSLogix5000Content SoftwareRevision="${revision}"><Controller Name="Fixture" ProcessorType="1756-L73"><Programs/><Tags/></Controller></RSLogix5000Content>`,
    [ownerPath]: descriptor(kind, attributes),
    [routinePath]: `<Routine Name="Logic" Type="${type}">${body}</Routine>`,
    [`${root}/Tags/Start.xml`]: '<Tag Name="Start" DataType="BOOL"/>',
    [`${root}/Tags/Ready.xml`]: '<Tag Name="Ready" DataType="BOOL"/>',
    ...extras,
  }).map(([path, text]) => [path, encode(text)]));
  const reads: string[] = [];
  const source = {
    entries: [...files].map(([path, bytes]) => ({ path, sizeBytes: bytes.length })),
    async readXmlHeader(path: string) { return encode(new TextDecoder().decode(files.get(path)).match(/^<[^>]+>/)![0]); },
    async readBytes(path: string, { offset, length }: { offset: number; length: number }) {
      reads.push(path);
      return files.get(path)!.slice(offset, offset + length);
    },
  };
  return { source, reads, ownerPath, routinePath };
}

describe('selected preview owner identity evidence', () => {
  it.each(['33.01', '34.01', '35.00'])('retains declared logical names across %s', async revision => {
    for (const kind of ['program', 'aoi'] as const) {
      const input = preview(kind, ' Name="LogicalName"', { revision });
      const index = await indexExplodedPreview(input.source);
      const owner = (kind === 'program' ? index.programs : index.aois)[0];
      expect(owner).toMatchObject({ name: 'LogicalName', nameAvailable: true, sourcePath: input.ownerPath });
      const loaded = await loadExplodedPreviewRoutine(input.source, index, input.routinePath);
      expect(loaded.routine).toMatchObject({ name: 'Logic', type: 'RLL' });
      expect(loaded.instructionContext).toBeDefined();
      expect(compareExplodedPreviewRoutines({ kind: 'loaded', result: loaded }, { kind: 'loaded', result: loaded })).toMatchObject({ available: true, routineDiffs: [] });
    }
  });

  it.each(['', ' Name=""', ' Name="   "', ' name="P"', ' xmlns:n="urn:other" n:Name="P"'])(
    'keeps a physical fallback without treating %s as a logical owner identity', async attributes => {
      for (const kind of ['program', 'aoi'] as const) {
        const input = preview(kind, attributes);
        const index = await indexExplodedPreview(input.source);
        expect(index.available).toBe(true);
        expect((kind === 'program' ? index.programs : index.aois)[0]).toMatchObject({ name: 'P', nameAvailable: false });
        expect(index.diagnostics).toContainEqual(expect.objectContaining({ code: 'UNAVAILABLE_PREVIEW_OWNER_IDENTITY', path: input.ownerPath }));
        input.reads.length = 0;
        const loaded = await loadExplodedPreviewRoutine(input.source, index, input.routinePath);
        expect(loaded.routine).toBeUndefined();
        expect(loaded.instructionContext).toBeUndefined();
        expect(loaded.sourcePath).toBe(input.routinePath);
        expect(loaded.diagnostics).toContainEqual(expect.objectContaining({ code: 'UNAVAILABLE_PREVIEW_OWNER_IDENTITY', path: input.ownerPath }));
        expect(input.reads).toEqual([]);
        const healthyInput = preview(kind);
        const healthy = await loadExplodedPreviewRoutine(healthyInput.source, await indexExplodedPreview(healthyInput.source), healthyInput.routinePath);
        expect(compareExplodedPreviewRoutines({ kind: 'loaded', result: loaded }, { kind: 'loaded', result: healthy })).toMatchObject({ available: false, routineDiffs: [] });
      }
    },
  );

  it.each(['RLL', 'ST', 'FBD'])('does not load a %s body when the selected owner has no declared name', async type => {
    const input = preview('program', '', { type });
    const index = await indexExplodedPreview(input.source);
    input.reads.length = 0;
    const result = await loadExplodedPreviewRoutine(input.source, index, input.routinePath);
    expect(result.routine).toBeUndefined();
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'UNAVAILABLE_PREVIEW_OWNER_IDENTITY' }));
    expect(input.reads).toEqual([]);
  });

  it('does not accept a declared name from a namespaced owner root', async () => {
    const input = preview('program', ' xmlns="urn:other" Name="P"');
    const index = await indexExplodedPreview(input.source);
    expect(index.diagnostics).toContainEqual(expect.objectContaining({ code: 'INVALID_PREVIEW_METADATA', path: input.ownerPath }));
    expect(index.programs[0]).toMatchObject({ name: 'P', nameAvailable: false });
    expect((await loadExplodedPreviewRoutine(input.source, index, input.routinePath)).routine).toBeUndefined();
  });

  it.each(['program', 'aoi'] as const)('does not assign a %s scope to duplicate declared logical owners', async kind => {
    const input = preview(kind, ' Name="P"', { extras: {
      [`${directory(kind, 'Q')}/Q.xml`]: descriptor(kind, ' Name="P"'),
      [`${directory(kind, 'Q')}/Routines/Other.xml`]: '<Routine Name="Other" Type="ST"><STContent/></Routine>',
    } });
    const index = await indexExplodedPreview(input.source);
    const owners = kind === 'program' ? index.programs : index.aois;
    expect(owners.map(owner => [owner.name, owner.nameAvailable])).toEqual([['P', false], ['P', false]]);
    expect(index.diagnostics.filter(issue => issue.code === 'UNAVAILABLE_PREVIEW_OWNER_IDENTITY')).toHaveLength(2);
    input.reads.length = 0;
    expect((await loadExplodedPreviewRoutine(input.source, index, input.routinePath)).routine).toBeUndefined();
    expect(input.reads).toEqual([]);
  });

  it('keeps program and AOI logical name scopes separate', async () => {
    const input = preview('program', ' Name="P"', { extras: {
      [`${directory('aoi')}/P.xml`]: descriptor('aoi', ' Name="P"'),
      [`${directory('aoi')}/Routines/Other.xml`]: '<Routine Name="Other" Type="ST"><STContent/></Routine>',
    } });
    const index = await indexExplodedPreview(input.source);
    expect(index.programs[0].nameAvailable).toBe(true);
    expect(index.aois[0].nameAvailable).toBe(true);
    expect(index.diagnostics.filter(issue => issue.code === 'UNAVAILABLE_PREVIEW_OWNER_IDENTITY')).toEqual([]);
  });
});
