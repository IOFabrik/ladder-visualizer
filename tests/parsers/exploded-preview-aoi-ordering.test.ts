import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { openExplodedPreview, parseDocumentString, type ParseResult, type PlcDocument } from '../../src';
import { openedPreviewStates } from '../../src/parsers/exploded-preview/open-exploded-preview';
import { readSourceAttributes } from '../../src/parsers/l5x/l5x-types';
import type { OrderedXmlNode } from '../../src/parsers/l5x/read-xml';
import cases from '../fixtures/exploded-preview/aoi-ordering/cases.json';
import nativeResults from '../fixtures/exploded-preview/aoi-ordering/native-results.json';
import { capturePreviewSnapshot } from '../../src/parsers/exploded-preview/inventory';
import { classifyPreviewLayout } from '../../src/parsers/exploded-preview/v2/layout';
import { readController } from '../../src/parsers/exploded-preview/v2/controller';

const fixture = new URL('../fixtures/exploded-preview/aoi-ordering/', import.meta.url);
const encode = (value: string) => new TextEncoder().encode(value);
const hash = (value: Uint8Array) => createHash('sha256').update(value).digest('hex');
function source(files: Record<string, string>, reverse = false) {
  const bytes = Object.fromEntries(Object.entries(files).map(([path, text]) => [path, encode(text)]));
  const manifest = { schemaVersion: 2, source: { path: 'Authored.ACD', sizeBytes: 0, sha256: hash(new Uint8Array()) },
    generator: { helperVersion: 'test', vendorRevision: '923a9675a53637515c8a5088ff7eed41a9b3eb82', formatVersion: 2,
      configurationSha256: hash(bytes['RSLogix5000Content/export-options.yaml']) }, fixture: { testGenerated: true },
    files: Object.entries(bytes).map(([path, value]) => ({ path, sizeBytes: value.byteLength, sha256: hash(value) })) };
  bytes['manifest.json'] = encode(JSON.stringify(manifest));
  const entries = Object.entries(bytes).map(([path, value]) => ({ path, sizeBytes: value.byteLength }));
  return { entries: reverse ? entries.reverse() : entries, readBytes: async (path: string) => bytes[path] };
}
function comparable(result: ParseResult<PlcDocument>) {
  const { sourceElements: _physicalHeaders, ...data } = result.data!;
  return { data, success: result.success, status: result.status, warnings: result.warnings };
}
function assemblyChildren(revision: Awaited<ReturnType<typeof openExplodedPreview>>) {
  return openedPreviewStates.get(revision)!.assembly!.controller!.ordered.find(node => Array.isArray(node.AddOnInstructionDefinitions))!
    .AddOnInstructionDefinitions as OrderedXmlNode[];
}
function inlineGraph(definitions: string, types = '') {
  return { 'RSLogix5000Content/export-options.yaml': cases[0].files['RSLogix5000Content/export-options.yaml'],
    'RSLogix5000Content/RSLogix5000Content.xml': `<RSLogix5000Content TargetName="Fixture" TargetType="Controller" SoftwareRevision="34.01"><Controller Name="Fixture"><DataTypes>${types}</DataTypes><AddOnInstructionDefinitions>${definitions}</AddOnInstructionDefinitions><Programs/></Controller></RSLogix5000Content>` };
}

const healthyProgramPath = 'RSLogix5000Content/Programs/HealthySibling/HealthySibling.xml';
const healthyRoutinePath = 'RSLogix5000Content/Programs/HealthySibling/Routines/Logic.xml';
const healthyFiles = {
  [healthyProgramPath]: '<Program Name="HealthySibling" MainRoutineName="Logic"><Routines/></Program>',
  [healthyRoutinePath]: '<Routine Name="Logic" Type="RLL"><RLLContent><Rung Number="0" Type="N"><Text>NOP();</Text></Rung></RLLContent></Routine>',
};

describe('whole-controller producer-compatible AOI ordering', () => {
  it.each(cases)('matches native order, IDs and coverage for $id', async test => {
    const reference = nativeResults.find(result => result.id === test.id)!;
    const revision = await openExplodedPreview(source('cycle' in test && test.cycle ? { ...test.files, ...healthyFiles } : test.files));
    expect(revision.integrity.status).toBe('valid');
    if ('cycle' in test && test.cycle) {
      expect('error' in reference && reference.error).toContain('Cyclic dependency detected among add-on instructions:');
      // Native implosion rejects this cycle. Preview parsing retains independently
      // readable resources and reports the ordering fault at each physical owner.
      expect(revision.parseResult.success).toBe(true);
      expect(revision.parseResult.status).toBe('partial');
      const resources = revision.parseResult.data!.resources;
      const program = resources.find(resource => resource.kind === 'program' && resource.data.name === 'HealthySibling')!;
      expect(program).toBeDefined();
      const routine = resources.find(resource => resource.kind === 'routine' && resource.ownerId === program.id)!;
      expect(routine.data).toMatchObject({ name: 'Logic' });
      expect(revision.resolveSource(routine.id).map(origin => origin.filePath)).toEqual([healthyRoutinePath]);
      expect(revision.ownersOf(healthyRoutinePath).some(resource => resource.id === routine.id)).toBe(true);
      for (const name of ['A', 'Z']) {
        expect(revision.diagnostics).toContainEqual(expect.objectContaining({
          code: 'PREVIEW_AOI_CYCLE', path: `RSLogix5000Content/AddOnInstructionDefinitions/${name}/${name}.xml`,
        }));
      }
      expect(revision.diagnostics.some(issue => issue.code === 'PREVIEW_AOI_CYCLE' && issue.path.includes('AddOnInstructionDefinitions'))).toBe(true);
      for (const [path, text] of Object.entries(test.files)) expect(revision.readRaw(path)).toEqual(encode(text));
      return;
    }
    expect(revision.diagnostics).toEqual([]);
    expect(revision.parseResult.success).toBe(true);
    const ordered = assemblyChildren(revision).filter(node => Object.keys(node).some(name => !name.startsWith('#') && name !== ':@' && !name.startsWith('?')));
    expect(ordered.map(node => readSourceAttributes(node[':@']).Marker)).toEqual(reference.orderMarkers);
    const oracleBytes = readFileSync(new URL(`oracles/${test.id}.L5X`, fixture));
    expect(hash(oracleBytes)).toBe('sha256' in reference ? reference.sha256 : undefined);
    const native = parseDocumentString(oracleBytes.toString('utf8'), 'l5x');
    expect(comparable(revision.parseResult)).toEqual(comparable(native));
    const shuffled = await openExplodedPreview(source(test.files, true));
    expect(comparable(shuffled.parseResult)).toEqual(comparable(revision.parseResult));
    for (const [path, text] of Object.entries(test.files)) expect(revision.readRaw(path)).toEqual(encode(text));
  });

  it('retains the reordered definition and RLL owners while finalization binds each actual operand scope', async () => {
    const test = cases.find(row => row.id === 'binding-and-origins')!;
    const revision = await openExplodedPreview(source(test.files));
    expect(revision.diagnostics).toEqual([]);
    const resources = revision.parseResult.data!.resources;
    const aois = resources.filter(resource => resource.kind === 'aoi');
    expect(aois.map(resource => resource.data.name)).toEqual(['Z', 'A']);
    const z = aois[0];
    if (z.kind !== 'aoi') throw new Error('Missing AOI Z');
    expect(z.data.parameters.map(parameter => parameter.name)).toEqual(['Zulu', 'Alpha']);
    expect(z.data.localTags.map(tag => tag.name)).toEqual(['ZLocal', 'ALocal']);
    expect(revision.resolveSource(z.id)[0].filePath).toBe('RSLogix5000Content/AddOnInstructionDefinitions/Z/Z.xml');
    const native = parseDocumentString(readFileSync(new URL('oracles/binding-and-origins.L5X', fixture), 'utf8'), 'l5x');
    expect(comparable(revision.parseResult)).toEqual(comparable(native));
    for (const name of ['P', 'Q']) {
      const owner = resources.find(resource => resource.kind === 'program' && resource.data.name === name)!;
      const routine = resources.find(resource => resource.kind === 'routine' && resource.ownerId === owner.id)!;
      const rung = resources.find(resource => resource.kind === 'rung' && resource.ownerId === routine.id)!;
      if (rung.kind !== 'rung') throw new Error('Missing call rung');
      expect(rung.data.instructions[0].category).toBe('aoi');
      expect(rung.data.instructions[0].binding).toBeDefined();
      const path = `RSLogix5000Content/Programs/${name}/Routines/Logic.xml`;
      expect(revision.resolveSource(rung.id)[0].filePath).toBe(path);
      expect(revision.ownersOf(path).some(resource => resource.id === routine.id)).toBe(true);
    }
  });

  it('removes only the first direct hint from named definitions and keeps the physical hint bytes available', async () => {
    const test = cases.find(row => row.id === 'conflicting-hints')!;
    const revision = await openExplodedPreview(source(test.files));
    const headers = revision.parseResult.data!.sourceElements!.filter(element => element.name === 'L5XGitPrevAOI');
    expect(headers).toHaveLength(1);
    expect(headers[0].attributes.Name).toBe('B');
    const origin = revision.resolveSource(headers[0].sourcePath)[0];
    expect(origin.filePath).toBe('RSLogix5000Content/AddOnInstructionDefinitions/A/A.xml');
    expect(origin.sourcePath).toContain('/L5XGitPrevAOI[2]');
    expect(revision.readRaw(origin.filePath)).toEqual(encode(test.files[origin.filePath as keyof typeof test.files]!));
  });

  it('walks a shallow XML graph with 12,000 transitive UDT dependencies without using the JS call stack', async () => {
    const base = cases.find(row => row.id === 'indirect-udt')!;
    const files: Record<string, string> = { ...base.files };
    delete files['RSLogix5000Content/DataTypes/Middle.xml'];
    const types = Array.from({ length: 12000 }, (_, index) => `<DataType Name="${index ? `T${index}` : 'Middle'}"><Members><Member Name="Value" DataType="${index === 11999 ? 'Z' : `T${index + 1}`}"/></Members></DataType>`).join('');
    const skeleton = 'RSLogix5000Content/RSLogix5000Content.xml';
    files[skeleton] = files[skeleton].replace('<DataTypes></DataTypes>', `<DataTypes>${types}</DataTypes>`);
    const input = source(files), snapshot = await capturePreviewSnapshot(input);
    try {
      const assembly = readController(snapshot, classifyPreviewLayout(snapshot));
      expect(assembly.diagnostics).toEqual([]);
      const group = assembly.controller!.grouped.AddOnInstructionDefinitions as { AddOnInstructionDefinition: Array<{ '@_Name': string }> };
      expect(group.AddOnInstructionDefinition.map(value => value['@_Name'])).toEqual(['Z', 'A']);
    } finally { snapshot.operation.dispose(); }
  });

  it('opens a long AOI chain within its node-derived work budget without retaining redundant transitive edges', async () => {
    const definitions = Array.from({ length: 1000 }, (_, index) => `<AddOnInstructionDefinition Name="A${index}"><Dependencies><Dependency Name="${index ? `A${index - 1}` : 'DINT'}"/></Dependencies></AddOnInstructionDefinition>`).join('');
    const revision = await openExplodedPreview(source(inlineGraph(definitions)), { resourceLimits: { maxXmlNodes: 4000 } });
    expect(revision.diagnostics).toEqual([]);
    expect(revision.parseResult.success).toBe(true);
    expect(revision.parseResult.data!.resources.filter(resource => resource.kind === 'aoi')).toHaveLength(1000);
  });

  it('bounds repeated shared-UDT fanout before allocating an excessive projected graph and keeps raw access', async () => {
    const members = Array.from({ length: 20 }, (_, index) => `<Member Name="M${index}" DataType="Z${index}"/>`).join('');
    const consumers = Array.from({ length: 20 }, (_, index) => `<AddOnInstructionDefinition Name="A${index}"><Dependencies><Dependency Name="Hub"/></Dependencies></AddOnInstructionDefinition>`).join('');
    const leaves = Array.from({ length: 20 }, (_, index) => `<AddOnInstructionDefinition Name="Z${index}"/>`).join('');
    const files = inlineGraph(consumers + leaves, `<DataType Name="Hub"><Members>${members}</Members></DataType>`);
    const healthy = await openExplodedPreview(source(files));
    expect(healthy.diagnostics).toEqual([]);
    expect(healthy.parseResult.success).toBe(true);
    const limited = await openExplodedPreview(source(files), { resourceLimits: { maxXmlNodes: 150 } });
    expect(limited.integrity.status).toBe('valid');
    expect(limited.parseResult.success).toBe(false);
    expect(limited.parseResult.data).toBeUndefined();
    expect(limited.diagnostics).toContainEqual(expect.objectContaining({ code: 'PREVIEW_AOI_GRAPH_LIMIT_EXCEEDED',
      path: 'RSLogix5000Content/RSLogix5000Content.xml' }));
    for (const [path, text] of Object.entries(files)) expect(limited.readRaw(path)).toEqual(encode(text));
  });
});
