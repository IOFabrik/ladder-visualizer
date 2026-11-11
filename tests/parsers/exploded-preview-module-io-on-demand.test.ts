import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { indexExplodedPreview, loadExplodedPreviewRoutine, type VerifiedExplodedPreviewSource } from '../../src';

const root = 'RSLogix5000Content';
const modulePath = `${root}/Modules/Physical.xml`;
const unrelated = `${root}/Modules/Unrelated.xml`;
const routine = `${root}/Programs/P/Routines/Logic.xml`;
const options = readFileSync(new URL('../fixtures/exploded-preview/day-of-week/current.preview/RSLogix5000Content/export-options.yaml', import.meta.url), 'utf8');
const schema = '<Module Name="Drive"><Communications><ConfigTag><Data Format="Decorated"><Structure DataType="AB:Drive:C:0"><DataValueMember Name="Rate" DataType="REAL"/></Structure></Data></ConfigTag><Connections><Connection Name="Standard"><InputTag Suffix="Feedback"><Data Format="Decorated"><Structure DataType="AB:Drive:I:0"><DataValueMember Name="Ready" DataType="BOOL"/><ArrayMember Name="Data" DataType="INT" Dimensions="10000"/><StructureMember Name="Status" DataType="AB:Status"><DataValueMember Name="Code" DataType="DINT"/></StructureMember><ArrayMember Name="Channels" DataType="AB:Channel" Dimensions="2"><Element Index="[0]"><Structure DataType="AB:Channel"><DataValueMember Name="Enabled" DataType="BOOL"/></Structure></Element></ArrayMember></Structure></Data></InputTag><OutputTag><Data Format="Decorated"><Structure DataType="AB:Drive:O:0"><ArrayMember Name="Data" DataType="DINT" Dimensions="2"/></Structure></Data></OutputTag></Connection></Connections></Communications></Module>';
const original = schema.replace('<DataValueMember Name="Ready" DataType="BOOL"/>', '<DataValueMember Name="Ready" DataType="BOOL" Value="12345" ForceValue="54321"/>').replace('<ArrayMember Name="Data" DataType="INT" Dimensions="10000"/>', '<ArrayMember Name="Data" DataType="INT" Dimensions="10000">' + '<Element Index="[0]" Value="987654321"/>'.repeat(10000) + '</ArrayMember>').replace('<Data Format="Decorated">', '<Data Format="L5K"><![CDATA[DO_NOT_TRANSPORT]]></Data><Data Format="Decorated">');
function fixture(text = 'XIC(Drive:Feedback.Ready)MOV(Drive:Feedback.Data[2],Drive:O.Data[0])XIC(Drive:Feedback.Channels[1].Enabled)MOV(Drive:Feedback.Status.Code,Drive:C.Rate);', overrides: Record<string, string> = {}) {
  const files = new Map(Object.entries({
    [`${root}/export-options.yaml`]: options,
    [`${root}/RSLogix5000Content.xml`]: '<RSLogix5000Content SoftwareRevision="34.01"><Controller Name="Test" ProcessorType="1756-L73"/></RSLogix5000Content>',
    [`${root}/Programs/P/P.xml`]: '<Program Name="P"/>',
    [routine]: `<Routine Name="Logic" Type="RLL"><RLLContent><Rung Type="N"><Text><![CDATA[${text}]]></Text></Rung></RLLContent></Routine>`,
    [modulePath]: original,
    [unrelated]: '<Module Name="Unrelated"><Communications><Connections><Connection Name="Unused"><InputTag DataType="AB:Unused:I:0"><Data Format="L5K">' + '9,'.repeat(200000) + '</Data></InputTag></Connection></Connections></Communications></Module>',
    ...overrides,
  }).map(([path, text]) => [path, new TextEncoder().encode(text)]));
  const reads: {path: string; offset: number; length: number}[] = [];
  const source: VerifiedExplodedPreviewSource = { entries: [...files].map(([path, bytes]) => ({path, sizeBytes: bytes.length})), async readBytes(path, range) {
    reads.push({path, ...range});
    return files.get(path)!.slice(range.offset, range.offset + range.length);
  } };
  return {source, reads};
}

describe('lazy module I/O schemas', () => {
  it('resolves scalar, nested, array and configuration members using a bounded source projection', async () => {
    const {source, reads} = fixture();
    const index = await indexExplodedPreview(source);
    const projections: string[] = [];
    reads.length = 0;
    const result = await loadExplodedPreviewRoutine({...source, async readXmlSchema(path, maxBytes) {
      expect(maxBytes).toBe(256 * 1024);
      projections.push(path);
      return new TextEncoder().encode(schema);
    }}, index, routine);
    expect(result.diagnostics).toEqual([]);
    expect(result.references.map(item => [item.operand, item.dataType])).toEqual([
      ['Drive:Feedback.Ready', 'BOOL'], ['Drive:Feedback.Data[2]', 'INT'], ['Drive:O.Data[0]', 'DINT'],
      ['Drive:Feedback.Channels[1].Enabled', 'BOOL'], ['Drive:Feedback.Status.Code', 'DINT'], ['Drive:C.Rate', 'REAL'],
    ]);
    expect(projections).toEqual([modulePath]);
    expect(reads.map(item => item.path)).toEqual([routine]);
  });

  it('streams and strips the referenced original module when no projection adapter exists', async () => {
    const {source, reads} = fixture();
    const index = await indexExplodedPreview(source);
    reads.length = 0;
    const result = await loadExplodedPreviewRoutine(source, index, routine);
    expect(result.diagnostics).toEqual([]);
    expect(result.references.map(item => item.dataType)).toEqual(['BOOL', 'INT', 'DINT', 'BOOL', 'DINT', 'REAL']);
    expect(reads.some(item => item.path === unrelated)).toBe(false);
    const chunks = reads.filter(item => item.path === modulePath);
    expect(chunks.length).toBeGreaterThan(1);
    expect(Math.max(...chunks.map(item => item.length))).toBeLessThanOrEqual(16 * 1024);
  });

  it('leaves duplicated generated tag names unresolved without reading any schema', async () => {
    const {source, reads} = fixture('XIC(Drive:I.Ready);', {[modulePath]: '<Module Name="Drive"><Communications><Connections><Connection Name="One"><InputTag DataType="AB:One:I:0"/></Connection><Connection Name="Two"><InputTag DataType="AB:Two:I:0"/></Connection></Connections></Communications></Module>'});
    const index = await indexExplodedPreview(source);
    reads.length = 0;
    const result = await loadExplodedPreviewRoutine(source, index, routine);
    expect(result.references[0].dataType).toBeUndefined();
    expect(result.diagnostics).toContainEqual(expect.objectContaining({code: 'UNRESOLVED_PREVIEW_REFERENCE'}));
    expect(reads.map(item => item.path)).toEqual([routine]);
  });

  it('keeps an explicit data type authoritative over a decorated module schema', async () => {
    const {source} = fixture('MOV(Drive:Feedback.Ready,Drive:C.Rate);', {[`${root}/DataTypes/Declared.xml`]: '<DataType Name="AB:Drive:I:0"><Members><Member Name="Ready" DataType="DINT"/></Members></DataType>'});
    const index = await indexExplodedPreview(source);
    const result = await loadExplodedPreviewRoutine({...source, async readXmlSchema() {return new TextEncoder().encode(schema);}}, index, routine);
    expect(result.diagnostics).toEqual([]);
    expect(result.references[0].dataType).toBe('DINT');
  });
});

it.skipIf(!process.env.AB_SAMPLES_ROOT)('resolves all twelve PowerFlex I/O references from the original module schema', async () => {
  const directory = join(process.env.AB_SAMPLES_ROOT!, 'ACD files/v34/EtherNet_IP_PowerFlex4x_SingleDrive.preview');
  const entries = readdirSync(directory, {recursive: true, withFileTypes: true}).filter(item => item.isFile()).map(item => join(item.parentPath, item.name)).map(path => ({path: relative(directory, path), sizeBytes: statSync(path).size}));
  const reads: string[] = [];
  const source = {entries, async readBytes(path: string, range: {offset: number; length: number}) {reads.push(path); return readFileSync(join(directory, path)).subarray(range.offset, range.offset + range.length);}};
  const index = await indexExplodedPreview(source);
  reads.length = 0;
  const result = await loadExplodedPreviewRoutine(source, index, `${root}/Programs/MainProgram/Routines/MainRoutine.xml`);
  const io = result.references.filter(item => item.operand.startsWith('PF40_Demo:'));
  expect(io).toHaveLength(12);
  expect(io.every(item => item.dataType === 'INT' || item.dataType === 'BOOL')).toBe(true);
  expect(result.diagnostics).toEqual([]);
  expect(new Set(reads.filter(path => path.includes('/Modules/')))).toEqual(new Set([`${root}/Modules/PF40_Demo.xml`]));
});
