import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { indexExplodedPreview, loadExplodedPreviewRoutine, type VerifiedExplodedPreviewSource } from '../../src';

const root = 'RSLogix5000Content';
const routine = `${root}/Programs/P/Routines/Logic.xml`;
const first = `${root}/Modules/PhysicalA.xml`;
const second = `${root}/Modules/PhysicalB.xml`;
const unrelated = `${root}/Modules/Unrelated.xml`;
const copy = `${root}/Tags/Copy.xml`;
const shared = 'AB:Shared:I:0';
const fields = '<DataValueMember Name="Ready" DataType="BOOL" Value="1"/><ArrayMember Name="Data" DataType="DINT" Dimensions="2"/><StructureMember Name="Nested" DataType="AB:Nested"><DataValueMember Name="Code" DataType="DINT"/></StructureMember><ArrayMember Name="Channels" DataType="AB:Channel" Dimensions="2"><Element Index="[0]"><Structure DataType="AB:Channel"><DataValueMember Name="Enabled" DataType="BOOL"/></Structure></Element></ArrayMember>';
const moduleXml = (name: string, members = fields, type = shared) => `<Module Name="${name}"><Communications><Connections><Connection Name="Standard"><InputTag DataType="${type}"><Data Format="Decorated"><Structure DataType="${type}">${members}</Structure></Data></InputTag></Connection></Connections></Communications></Module>`;
const options = readFileSync(new URL('../fixtures/exploded-preview/day-of-week/current.preview/RSLogix5000Content/export-options.yaml', import.meta.url), 'utf8');
function fixture(text = 'XIC(Copy.Ready)MOV(Copy.Nested.Code,Copy.Data[0])XIC(Copy.Channels[1].Enabled)MOV(Wrapped.Payload.Nested.Code,AliasCode);', overrides: Record<string, string> = {}) {
  const texts = {
    [`${root}/export-options.yaml`]: options,
    [`${root}/RSLogix5000Content.xml`]: '<RSLogix5000Content SoftwareRevision="34.01"><Controller Name="Fixture" ProcessorType="1756-L73"/></RSLogix5000Content>',
    [`${root}/Programs/P/P.xml`]: '<Program Name="P"/>',
    [routine]: `<Routine Name="Logic" Type="RLL"><RLLContent><Rung Type="N"><Text><![CDATA[${text}]]></Text></Rung></RLLContent></Routine>`,
    [copy]: `<Tag Name="Copy" DataType="${shared}"><Data Format="L5K">${'8,'.repeat(200000)}</Data></Tag>`,
    [`${root}/Tags/Wrapped.xml`]: '<Tag Name="Wrapped" DataType="Record"/>',
    [`${root}/Tags/Alias.xml`]: '<Tag Name="AliasCode" TagType="Alias" AliasFor="Copy.Nested.Code"/>',
    [`${root}/DataTypes/Record.xml`]: `<DataType Name="Record"><Members><Member Name="Payload" DataType="${shared}"/></Members></DataType>`,
    [first]: moduleXml('ModuleA'), [second]: moduleXml('ModuleB'),
    [unrelated]: moduleXml('Unrelated', '<ArrayMember Name="Payload" DataType="DINT" Dimensions="200000">' + '<Element Index="[0]" Value="987654321"/>'.repeat(10000) + '</ArrayMember>', 'AB:Unrelated:I:0'),
    ...overrides,
  };
  const files = new Map(Object.entries(texts).map(([path, xml]) => [path, new TextEncoder().encode(xml)]));
  const reads: string[] = [], schemas: string[] = [];
  const source: VerifiedExplodedPreviewSource = {entries: [...files].map(([path, bytes]) => ({path, sizeBytes: bytes.length})), async readBytes(path, range) {
    reads.push(path);
    return files.get(path)!.slice(range.offset, range.offset + range.length);
  }, async readXmlSchema(path, maxBytes) {
    expect(maxBytes).toBe(256 * 1024);
    schemas.push(path);
    return files.get(path)!;
  }};
  return {source, reads, schemas};
}

describe('module-defined types reached through ordinary declarations', () => {
  it('resolves ordinary, alias, UDT and structured-array chains with matching schemas cached once', async () => {
    const {source, reads, schemas} = fixture();
    const index = await indexExplodedPreview(source);
    reads.length = 0;
    const result = await loadExplodedPreviewRoutine(source, index, routine);
    expect(result.diagnostics).toEqual([]);
    expect(result.references.map(item => item.dataType)).toEqual(['BOOL', 'DINT', 'DINT', 'BOOL', 'DINT', 'DINT']);
    expect(schemas).toEqual([first, second]);
    expect(reads).toEqual([routine, `${root}/DataTypes/Record.xml`]);
  });

  it('merges consistent provider schemas using the existing member inference', async () => {
    const {source, schemas} = fixture('XIC(Copy.Extra);', {[second]: moduleXml('ModuleB', '<DataValueMember Name="Extra" DataType="BOOL"/>')});
    const index = await indexExplodedPreview(source);
    const result = await loadExplodedPreviewRoutine(source, index, routine);
    expect(result.diagnostics).toEqual([]);
    expect(result.references[0].dataType).toBe('BOOL');
    expect(schemas).toEqual([first, second]);
  });

  it('follows a newly reached nested type to its indexed module provider', async () => {
    const {source, schemas} = fixture('MOV(Copy.Nested.Code,Copy.Data[0]);', {
      [first]: moduleXml('ModuleA', fields.replace('<StructureMember Name="Nested" DataType="AB:Nested"><DataValueMember Name="Code" DataType="DINT"/></StructureMember>', '<StructureMember Name="Nested" DataType="AB:Nested"/>')),
      [second]: moduleXml('ModuleB', '<DataValueMember Name="Code" DataType="DINT"/>', 'AB:Nested'),
    });
    const index = await indexExplodedPreview(source);
    const result = await loadExplodedPreviewRoutine(source, index, routine);
    expect(result.diagnostics).toEqual([]);
    expect(result.references.map(item => item.dataType)).toEqual(['DINT', 'DINT']);
    expect(schemas).toEqual([first, second]);
  });

  it.each([
    ['member type', fields.replace('Name="Ready" DataType="BOOL"', 'Name="Ready" DataType="DINT"'), 'Copy.Ready'],
    ['array dimensions', fields.replace('Name="Data" DataType="DINT" Dimensions="2"', 'Name="Data" DataType="DINT" Dimensions="3"'), 'Copy.Data[0]'],
    ['nested member type', fields.replace('Name="Code" DataType="DINT"', 'Name="Code" DataType="REAL"'), 'Copy.Nested.Code'],
  ])('keeps conflicting %s providers unresolved', async (_, conflicting, operand) => {
    const {source, schemas} = fixture(`XIC(${operand});`, {[second]: moduleXml('ModuleB', conflicting)});
    const index = await indexExplodedPreview(source);
    const result = await loadExplodedPreviewRoutine(source, index, routine);
    expect(result.references[0].dataType).toBeUndefined();
    expect(result.diagnostics).toContainEqual(expect.objectContaining({code: 'UNRESOLVED_PREVIEW_REFERENCE'}));
    expect(schemas).toEqual([first, second]);
  });

  it('keeps a direct module operand scoped to its physical schema owner', async () => {
    const {source, schemas} = fixture('XIC(ModuleA:I.Ready);', {[second]: moduleXml('ModuleB', fields.replace('Name="Ready" DataType="BOOL"', 'Name="Ready" DataType="DINT"'))});
    const index = await indexExplodedPreview(source);
    const result = await loadExplodedPreviewRoutine(source, index, routine);
    expect(result.diagnostics).toEqual([]);
    expect(result.references[0].dataType).toBe('BOOL');
    expect(schemas).toEqual([first]);
  });

  it('uses an explicit detached data type without loading matching module schemas', async () => {
    const {source, schemas, reads} = fixture('XIC(Copy.Ready);', {[`${root}/DataTypes/Override.xml`]: `<DataType Name="${shared}"><Members><Member Name="Ready" DataType="DINT"/></Members></DataType>`});
    const index = await indexExplodedPreview(source);
    reads.length = 0;
    const result = await loadExplodedPreviewRoutine(source, index, routine);
    expect(result.diagnostics).toEqual([]);
    expect(result.references[0].dataType).toBe('DINT');
    expect(schemas).toEqual([]);
    expect(reads).toEqual([routine, `${root}/DataTypes/Override.xml`]);
  });

  it('does not replace ambiguous explicit types with module inference', async () => {
    const definition = `<DataType Name="${shared}"><Members><Member Name="Ready" DataType="BOOL"/></Members></DataType>`;
    const {source, schemas} = fixture('XIC(Copy.Ready);', {[`${root}/DataTypes/One.xml`]: definition, [`${root}/DataTypes/Two.xml`]: definition});
    const index = await indexExplodedPreview(source);
    const result = await loadExplodedPreviewRoutine(source, index, routine);
    expect(result.references[0].dataType).toBeUndefined();
    expect(schemas).toEqual([]);
  });

  it.each([
    ['an oversized', ' '.repeat(256 * 1024) + '<Module Name="First"/>'], ['an empty', ''],
    ['a damaged', '<Module><Unclosed></Module>'], ['an unsafe', '<!DOCTYPE Module><Module/>'],
  ])('rejects %s schema projection without reading the original', async (_, projection) => {
    const {source, reads} = fixture('XIC(Copy.Ready);');
    const index = await indexExplodedPreview(source);
    reads.length = 0;
    const result = await loadExplodedPreviewRoutine({...source, async readXmlSchema() {return new TextEncoder().encode(projection);}}, index, routine);
    expect(result.routine).toBeDefined();
    expect(result.references.some(item => item.dataType !== undefined)).toBe(false);
    expect(result.diagnostics.length).toBeGreaterThan(0);
    expect(reads).toEqual([routine]);
  });

  it('rejects a mismatched physical owner without accepting partial matching providers', async () => {
    const {source, schemas} = fixture('XIC(Copy.Ready)XIC(Copy.Channels[0].Enabled);');
    const index = await indexExplodedPreview(source);
    const invalid = {...source, async readXmlSchema(path: string, limit: number) {
      const bytes = await source.readXmlSchema!(path, limit);
      return path === second ? new TextEncoder().encode(moduleXml('WrongOwner')) : bytes;
    }};
    const result = await loadExplodedPreviewRoutine(invalid, index, routine);
    expect(result.references.every(item => item.dataType === undefined)).toBe(true);
    expect(result.diagnostics).toContainEqual(expect.objectContaining({code: 'INVALID_PREVIEW_MODULE_SCHEMA', path: second}));
    expect(schemas).toEqual([first, second]);
  });
});

it.skipIf(!process.env.AB_SAMPLES_ROOT)('resolves native SOE_DataTemp members without reading its value or unrelated module schemas', async () => {
  const directory = join(process.env.AB_SAMPLES_ROOT!, 'ACD files/v34/SOE_Module_FIFOExtract.preview');
  const entries = readdirSync(directory, {recursive: true, withFileTypes: true}).filter(item => item.isFile()).map(item => join(item.parentPath, item.name)).map(path => ({path: relative(directory, path), sizeBytes: statSync(path).size}));
  const reads: string[] = [];
  const source = {entries, async readBytes(path: string, range: {offset: number; length: number}) {reads.push(path); return readFileSync(join(directory, path)).subarray(range.offset, range.offset + range.length);}};
  const index = await indexExplodedPreview(source);
  for (const name of ['SOE_ExtractFifo', 'SOE_MainRoutine']) {
    reads.length = 0;
    const result = await loadExplodedPreviewRoutine(source, index, `${root}/Programs/MainProgram/Routines/${name}.xml`);
    const references = result.references.filter(item => item.operand.startsWith('SOE_DataTemp[') && /\.(Fault|EventNumber)$/.test(item.operand));
    expect(references.length).toBe(name === 'SOE_ExtractFifo' ? 2 : 1);
    expect(references.every(item => item.dataType === 'DINT')).toBe(true);
    expect(result.diagnostics).toEqual([]);
    expect(reads).not.toContain(`${root}/Tags/SOE_DataTemp.xml`);
    expect(new Set(reads.filter(path => path.includes('/Modules/')))).toEqual(new Set(['SOE_Breakers_BankA', 'SOE_Breakers_BankC', 'SOE_Breakers_BankD'].map(name => `${root}/Modules/${name}.xml`)));
  }
});
