import { describe, expect, it } from 'vitest';
import { compareExplodedPreviewRoutines, indexExplodedPreview, loadExplodedPreviewRoutine, parseString, type VerifiedExplodedPreviewSource } from '../../src';

const root = 'RSLogix5000Content';
const routinePath = `${root}/Programs/P/Routines/Logic.xml`;
const aoiPath = `${root}/AddOnInstructionDefinitions/A/A.xml`;
const otherOwnerPath = `${root}/Programs/Q/Q.xml`;
const encode = (text: string) => new TextEncoder().encode(text);
type Identity = 'known' | 'missing' | 'empty' | 'blank' | 'duplicate' | 'missing parameter' | 'blank parameter' | 'duplicate parameter' | 'missing local tag';

function preview(identity: Identity, type = 'FBD', usage = 'Output', instruction = 'A(Instance,Command,Running);') {
  const extraParameter = identity === 'missing parameter' ? '<Parameter DataType="BOOL" Usage="Input"/>'
    : identity === 'blank parameter' ? '<Parameter Name="   " DataType="BOOL" Usage="Input"/>'
      : identity === 'duplicate parameter' ? '<Parameter Name="Command" DataType="BOOL" Usage="Output"/>' : '';
  const parameters = `<Parameters><Parameter Name="Command" DataType="BOOL" Usage="Input" Visible="true"/><Parameter Name="Running" DataType="BOOL" Usage="${usage}" Visible="true"/>${extraParameter}</Parameters>`;
  const attributes = identity === 'missing' ? '' : identity === 'empty' ? ' Name=""' : identity === 'blank' ? ' Name="   "' : ' Name="A"';
  const aoiXml = `<AddOnInstructionDefinition${attributes}>${parameters}${identity === 'missing local tag' ? '<LocalTags><LocalTag DataType="DINT"/></LocalTags>' : ''}<Routines/></AddOnInstructionDefinition>`;
  const routineXml = `<Routine Name="Logic" Type="${type}">${type === 'FBD'
    ? '<FBDContent SheetSize="A4" SheetOrientation="Landscape"><Sheet Number="1"><AddOnInstruction Name="A" ID="1" X="100" Y="100" Operand="Instance" VisiblePins="Command Running"/></Sheet></FBDContent>'
    : `<RLLContent><Rung Type="N"><Text><![CDATA[${instruction}]]></Text></Rung></RLLContent>`}</Routine>`;
  const files: Record<string, string> = {
    [`${root}/export-options.yaml`]: 'schema_version: 2\nserialization_format: Xml\nxml_attribute_per_line: false\nomit_export_date: true\nunsafe_skip_dependency_check: false\n',
    [`${root}/${root}.xml`]: '<RSLogix5000Content SoftwareRevision="34.01"><Controller Name="Fixture" ProcessorType="1756-L73"><Programs/><Tags/></Controller></RSLogix5000Content>',
    [`${root}/Programs/P/P.xml`]: '<Program Name="P"><Tags><Tag Name="Flag" DataType="DINT"/></Tags><Routines/></Program>',
    [otherOwnerPath]: '<Program><Tags><Tag Name="Flag" DataType="BOOL"><Data Format="L5K"><![CDATA[private value]]></Data></Tag></Tags><Routines/></Program>',
    [aoiPath]: aoiXml,
    [routinePath]: routineXml,
    [`${root}/Tags/Instance.xml`]: '<Tag Name="Instance" DataType="A"><Data Format="L5K"><![CDATA[private value]]></Data></Tag>',
    [`${root}/Tags/Command.xml`]: '<Tag Name="Command" DataType="BOOL"/>',
    [`${root}/Tags/Running.xml`]: '<Tag Name="Running" DataType="BOOL"/>',
    [`${root}/Tags/Flag.xml`]: '<Tag Name="Flag" DataType="REAL"/>',
    [`${root}/Tags/Alias.xml`]: '<Tag Name="Alias" TagType="Alias" AliasFor="Program:Q.Flag"/>',
    ...(identity === 'duplicate' ? { [`${root}/AddOnInstructionDefinitions/B/B.xml`]: `<AddOnInstructionDefinition Name="A">${parameters}<Routines/></AddOnInstructionDefinition>` } : {}),
  };
  const bytes = new Map(Object.entries(files).map(([path, text]) => [path, encode(text)]));
  const reads: string[] = [], schemas: string[] = [];
  const source: VerifiedExplodedPreviewSource = {
    entries: [...bytes].map(([path, value]) => ({ path, sizeBytes: value.length })),
    async readXmlHeader(path) { return encode(files[path].match(/^<[^>]+>/)![0]); },
    async readXmlMetadata(path) { return encode(files[path].replace(/<Data\b[\s\S]*?<\/Data>/g, '')); },
    async readBytes(path, range) {
      reads.push(path);
      return bytes.get(path)!.slice(range.offset, range.offset + range.length);
    },
    async readXmlDeclarationSchema(path) { schemas.push(path); throw new Error('No value schema is required'); },
  };
  return { source, reads, schemas, aoiXml, routineXml };
}

async function load(input: ReturnType<typeof preview>) {
  const index = await indexExplodedPreview(input.source);
  input.reads.length = 0;
  const result = await loadExplodedPreviewRoutine(input.source, index, routinePath);
  expect(result.routine).toBeDefined();
  expect(input.reads).toEqual([routinePath]);
  expect(input.schemas).toEqual([]);
  return { index, result };
}

describe('selected routine required context identity', () => {
  it('keeps a named callable interface usable when only an unrelated local tag name is unavailable', async () => {
    const { index, result } = await load(preview('missing local tag'));
    expect(index.diagnostics).toContainEqual(expect.objectContaining({ code: 'UNAVAILABLE_PREVIEW_ENTITY_IDENTITY', path: aoiPath }));
    expect(result.routine?.fbd?.sheets[0].elements[0].kind).toBe('add-on-instruction');
    expect(result.routine?.fbd?.diagnostics).toEqual([]);
    expect(result.instructionContext?.rll?.aois).toHaveLength(1);
  });

  it.each(['missing', 'empty', 'blank', 'duplicate', 'missing parameter', 'blank parameter', 'duplicate parameter'] as const)(
    'retains unknown FBD context for a called AOI with %s identity evidence', async identity => {
      const { index, result } = await load(preview(identity));
      expect(index.available).toBe(true);
      expect(index.aois[0].name).toBe('A');
      expect(result.routine?.fbd?.sheets[0].elements[0]).toMatchObject({ kind: 'placeholder', reasonCodes: ['unresolved-metadata'] });
      expect(result.routine?.fbd?.diagnostics).toContainEqual(expect.objectContaining({ code: 'FBD_UNKNOWN_AOI' }));
      expect(result.instructionContext?.rll?.aois).toEqual([]);
      expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'UNAVAILABLE_PREVIEW_AOI_CONTEXT', path: aoiPath }));
    },
  );

  it('matches native FBD normalization for an anonymous AOI definition', async () => {
    const input = preview('missing');
    const { result } = await load(input);
    const native = parseString(`<RSLogix5000Content SchemaRevision="1.0" SoftwareRevision="34.01" TargetName="Fixture" TargetType="Controller"><Controller Name="Fixture"><AddOnInstructionDefinitions>${input.aoiXml}</AddOnInstructionDefinitions><Programs><Program Name="P"><Routines>${input.routineXml}</Routines></Program></Programs></Controller></RSLogix5000Content>`, 'l5x');
    expect(native.success).toBe(true);
    expect(result.routine?.fbd).toEqual(native.data?.programs[0].routines[0].fbd);
  });

  it('does not turn changing anonymous parameter usage into a complete supported FBD change', async () => {
    const previous = (await load(preview('missing', 'FBD', 'Output'))).result;
    const current = (await load(preview('missing', 'FBD', 'Input'))).result;
    expect(previous.routine?.fbd).toEqual(current.routine?.fbd);
    const comparison = compareExplodedPreviewRoutines({ kind: 'loaded', result: previous }, { kind: 'loaded', result: current });
    expect(comparison.available).toBe(true);
    expect(comparison.routineDiffs).toEqual([]);
  });

  it('keeps healthy and unavailable AOI interfaces independent between comparison sides', async () => {
    const unknown = (await load(preview('missing'))).result;
    const healthy = (await load(preview('known'))).result;
    expect(unknown.routine?.fbd?.sheets[0].elements[0].kind).toBe('placeholder');
    expect(unknown.instructionContext?.rll?.aois).toEqual([]);
    expect(healthy.routine?.fbd?.sheets[0].elements[0]).toMatchObject({ kind: 'add-on-instruction', ports: [
      expect.objectContaining({ id: 'Command', direction: 'input' }), expect.objectContaining({ id: 'Running', direction: 'output' }),
    ] });
    expect(healthy.instructionContext?.rll?.aois).toHaveLength(1);
    const comparison = compareExplodedPreviewRoutines({ kind: 'loaded', result: unknown }, { kind: 'loaded', result: healthy });
    expect(comparison.available).toBe(true);
    expect(comparison.previous).toEqual({ kind: 'loaded', result: unknown });
    expect(comparison.current).toEqual({ kind: 'loaded', result: healthy });
    expect(comparison.routineDiffs[0].fbdDiff?.sheets[0].elements).toContainEqual(expect.objectContaining({
      oldValue: expect.objectContaining({ kind: 'placeholder' }), categories: ['unknown'],
    }));
  });

  it.each(['missing', 'empty', 'blank', 'duplicate', 'missing parameter', 'blank parameter', 'duplicate parameter'] as const)(
    'does not bind RLL instructions to an AOI with %s identity evidence', async identity => {
      const { result } = await load(preview(identity, 'RLL'));
      expect(result.routine?.rungs[0].instructions[0].binding?.status).toBe('unavailable');
      expect(result.instructionContext?.rll?.aois).toEqual([]);
      expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'UNAVAILABLE_PREVIEW_AOI_CONTEXT', path: aoiPath }));
    },
  );

  it.each(['missing', 'duplicate', 'missing parameter', 'duplicate parameter'] as const)('does not infer AOI member types from %s context', async identity => {
    const { result } = await load(preview(identity, 'RLL', 'Output', 'XIC(Instance.Command);'));
    expect(result.references).toContainEqual(expect.objectContaining({ operand: 'Instance.Command', dataType: undefined }));
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'UNRESOLVED_PREVIEW_REFERENCE' }));
    const healthy = (await load(preview('known', 'RLL', 'Output', 'XIC(Instance.Command);'))).result;
    expect(healthy.references).toContainEqual(expect.objectContaining({ operand: 'Instance.Command', dataType: 'BOOL' }));
  });

  it('does not resolve qualified names or aliases through an anonymous program physical name', async () => {
    const { result } = await load(preview('known', 'RLL', 'Output', 'XIC(Program:Q.Flag)XIC(Alias);'));
    expect(result.references).toContainEqual({ operand: 'Program:Q.Flag', declaration: undefined, dataType: undefined });
    expect(result.references).toContainEqual(expect.objectContaining({ operand: 'Alias', dataType: undefined }));
    expect(result.diagnostics.filter(item => item.code === 'UNRESOLVED_PREVIEW_REFERENCE')).toHaveLength(2);
  });
});
