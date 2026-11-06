import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { openExplodedPreview, parseDocumentString, type ParseResult, type PlcDocument, type PlcResource } from '../../src';
import cases from '../fixtures/exploded-preview/fbd-context/cases.json';
import nativeResults from '../fixtures/exploded-preview/fbd-context/native-results.json';

const fixture = new URL('../fixtures/exploded-preview/fbd-context/', import.meta.url);
const encode = (value: string) => new TextEncoder().encode(value);
const hash = (value: Uint8Array) => createHash('sha256').update(value).digest('hex');
type Enumeration = 'original' | 'reverse' | 'tags-last' | 'aoi-last' | 'late-reads';
function source(files: Record<string, string>, order: Enumeration = 'original') {
  const bytes = Object.fromEntries(Object.entries(files).map(([path, text]) => [path, encode(text)]));
  bytes['manifest.json'] = encode(JSON.stringify({ schemaVersion: 2, fixture: { testGenerated: true },
    source: { path: 'Authored.ACD', sizeBytes: 0, sha256: hash(new Uint8Array()) },
    generator: { helperVersion: 'test', vendorRevision: '923a9675a53637515c8a5088ff7eed41a9b3eb82', formatVersion: 2,
      configurationSha256: hash(bytes['RSLogix5000Content/export-options.yaml']) },
    files: Object.entries(bytes).map(([path, value]) => ({ path, sizeBytes: value.byteLength, sha256: hash(value) })) }));
  const entries = Object.entries(bytes).map(([path, value]) => ({ path, sizeBytes: value.byteLength }));
  if (order === 'reverse') entries.reverse();
  else if (order === 'tags-last' || order === 'aoi-last') {
    const selected = order === 'tags-last' ? '/Tags/' : '/AddOnInstructionDefinitions/';
    entries.sort((left, right) => Number(left.path.includes(selected)) - Number(right.path.includes(selected)));
  }
  return { entries, readBytes: async (path: string) => {
    if (order === 'late-reads' && (path.includes('/Tags/') || path.includes('/AddOnInstructionDefinitions/')))
      await new Promise(resolve => setTimeout(resolve, 5));
    return bytes[path];
  } };
}
function comparable(result: ParseResult<PlcDocument>) {
  const { sourceElements: _physicalHeaders, ...data } = result.data!;
  return { data, success: result.success, status: result.status, warnings: result.warnings };
}
function routine(document: PlcDocument, ownerKind: 'program' | 'aoi', name: string, routineName = 'MainFBD') {
  const owner = document.resources.find(row => row.kind === ownerKind && row.data.name === name)!;
  expect(owner).toBeDefined();
  const selected = document.resources.find((row): row is Extract<PlcResource, { kind: 'routine' }> =>
    row.kind === 'routine' && row.ownerId === owner.id && row.data.name === routineName)!;
  expect(selected).toBeDefined();
  expect(selected.data.type).toBe('FBD');
  expect(selected.data.fbd).toBeDefined();
  return { owner, selected, body: selected.data.fbd! };
}

describe('cross-file FBD context parity through the public preview builder', () => {
  it.each(cases)('matches the complete native document, ownership, coverage and original bytes for $id', async test => {
    const preview = await openExplodedPreview(source(test.files));
    expect(preview.integrity.status).toBe('valid');
    expect(preview.diagnostics).toEqual([]);
    expect(preview.parseResult.success).toBe(true);
    const bytes = readFileSync(new URL(`oracles/${test.id}.L5X`, fixture));
    expect(hash(bytes)).toBe(nativeResults.find(row => row.id === test.id)!.sha256);
    const native = parseDocumentString(bytes.toString('utf8'), 'l5x');
    expect(comparable(preview.parseResult)).toEqual(comparable(native));
    for (const [path, text] of Object.entries(test.files)) expect(preview.readRaw(path)).toEqual(encode(text));
    const { owner, selected } = routine(preview.parseResult.data!, 'program', 'ProcessSimulation');
    expect(selected.ownerId).toBe(owner.id);
    const path = 'RSLogix5000Content/Programs/ProcessSimulation/Routines/MainFBD.xml';
    expect(preview.resolveSource(selected.id)[0]).toMatchObject({ filePath: path, sourcePath: '/Routine', resourceId: selected.id });
    expect(preview.ownersOf(path).some(resource => resource.id === selected.id)).toBe(true);
  });

  it('resolves supported sheets, Blocks, connections and distinct decorated operand types in the actual program scopes', async () => {
    const test = cases.find(row => row.id === 'level-context')!;
    const preview = await openExplodedPreview(source(test.files));
    expect(preview.diagnostics).toEqual([]);
    const { selected, body } = routine(preview.parseResult.data!, 'program', 'ProcessSimulation');
    expect(body.diagnostics).toEqual([]);
    expect(body.sheets).toHaveLength(1);
    const sheet = body.sheets[0];
    const add = sheet.elements.find(row => row.kind === 'block' && row.operand === 'SharedBlock');
    expect(add).toMatchObject({ kind: 'block', instruction: 'ADD', ports: [
      { id: 'SourceA', dataType: 'REAL', direction: 'input' },
      { id: 'SourceB', dataType: 'REAL', direction: 'input' },
      { id: 'Dest', dataType: 'REAL', direction: 'output' },
    ] });
    const limit = sheet.elements.find(row => row.kind === 'block' && row.operand === 'LimitBlock');
    expect(limit).toMatchObject({ kind: 'block', instruction: 'HLL', ports: [
      { id: 'In', dataType: 'REAL', direction: 'input' }, { id: 'Out', dataType: 'REAL', direction: 'output' },
      { id: 'HighAlarm', dataType: 'BOOL', direction: 'output' }, { id: 'LowAlarm', dataType: 'BOOL', direction: 'output' },
    ] });
    expect(sheet.connections).toEqual([
      expect.objectContaining({ from: { elementId: '0', port: 'value' }, to: { elementId: '2', port: 'SourceA' } }),
      expect.objectContaining({ from: { elementId: '2', port: 'Dest' }, to: { elementId: '4', port: 'In' } }),
      expect.objectContaining({ from: { elementId: '4', port: 'Out' }, to: { elementId: '9', port: 'value' } }),
    ]);
    const other = routine(preview.parseResult.data!, 'program', 'Other').body.sheets[0].elements.find(row => row.kind === 'block');
    expect(other).toMatchObject({ kind: 'block', operand: 'SharedBlock', ports: [
      { id: 'SourceA', dataType: 'DINT' }, { id: 'SourceB', dataType: 'DINT' }, { id: 'Dest', dataType: 'DINT' },
    ] });
    const blockPath = `${selected.sourcePath}/FBDContent[1]/Sheet[1]/Block[1]/@Operand`;
    expect(preview.resolveSource(blockPath)[0]).toMatchObject({
      filePath: 'RSLogix5000Content/Programs/ProcessSimulation/Routines/MainFBD.xml',
      sourcePath: '/Routine/FBDContent[1]/Sheet[1]/Block[1]', memberPath: '/@Operand',
    });
  });

  it('supplies processor and software context before built-in Function metadata is resolved', async () => {
    const test = cases.find(row => row.id === 'level-context')!;
    const preview = await openExplodedPreview(source(test.files));
    expect(preview.diagnostics).toEqual([]);
    const body = routine(preview.parseResult.data!, 'program', 'ProcessSimulation').body;
    const add = body.sheets[0].elements.find(row => row.id === '6');
    expect(add).toMatchObject({ kind: 'function', instruction: 'ADD', ports: [
      { id: 'SourceA', direction: 'input', defaultVisible: true },
      { id: 'SourceB', direction: 'input', defaultVisible: true },
      { id: 'Dest', direction: 'output', defaultVisible: true },
    ] });
    expect(body.diagnostics).toEqual([]);
  });

  it('resolves a detached AOI interface and AOI-owned decorated operands without importing another owner scope', async () => {
    const test = cases.find(row => row.id === 'aoi-context')!;
    const preview = await openExplodedPreview(source(test.files));
    expect(preview.diagnostics).toEqual([]);
    const body = routine(preview.parseResult.data!, 'program', 'ProcessSimulation').body;
    expect(body.diagnostics).toEqual([]);
    const aoi = body.sheets[0].elements.find(row => row.kind === 'add-on-instruction');
    expect(aoi).toMatchObject({ kind: 'add-on-instruction', name: 'ValveAOI', operand: 'Valve_01',
      ports: [{ id: 'Command', direction: 'input' }, { id: 'Feedback', direction: 'input' }, { id: 'Running', direction: 'output' }],
      bindings: [{ name: 'State', argument: 'ValveState' }],
    });
    const owned = routine(preview.parseResult.data!, 'aoi', 'ValveAOI', 'Logic');
    expect(owned.body.diagnostics).toEqual([]);
    expect(owned.body.sheets[0].elements.find(row => row.kind === 'block')).toMatchObject({
      kind: 'block', operand: 'SharedBlock', ports: [
        { id: 'LocalIn', dataType: 'REAL', direction: 'input' }, { id: 'LocalOut', dataType: 'BOOL', direction: 'output' },
      ],
    });
    expect(preview.resolveSource(owned.selected.id)[0].filePath).toBe('RSLogix5000Content/AddOnInstructionDefinitions/ZValve/Routines/Logic.xml');
  });

  it.each(['reverse', 'tags-last', 'aoi-last', 'late-reads'] as const)('keeps native FBD models, warning codes, IDs and source lookup stable for %s', async order => {
    for (const test of cases) {
      const ordinary = await openExplodedPreview(source(test.files));
      const changed = await openExplodedPreview(source(test.files, order));
      expect(comparable(changed.parseResult)).toEqual(comparable(ordinary.parseResult));
      expect(changed.diagnostics).toEqual([]);
      for (const selected of ordinary.parseResult.data!.resources.filter(row => row.kind === 'routine'))
        expect(changed.resolveSource(selected.id)).toEqual(ordinary.resolveSource(selected.id));
    }
  });
});
