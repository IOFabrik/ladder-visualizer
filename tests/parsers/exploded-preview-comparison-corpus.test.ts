import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { readFileSync, mkdtempSync, rmSync, writeFileSync, mkdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { describe, expect, it } from 'vitest';
import * as api from '../../src';

const harnessPath = new URL('../../scripts/exploded-preview-corpus.mjs', import.meta.url).href;
const harness = () => import(/* @vite-ignore */ harnessPath);
const fixture = new URL('../fixtures/exploded-preview/comparison-corpus/', import.meta.url);
const encode = (text: string) => new TextEncoder().encode(text);
const hash = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
const bytes = (files: Record<string, string>) => Object.fromEntries(Object.entries(files).map(([path, text]) => [path, encode(text)]));
const supplier = (files: Record<string, Uint8Array>, reverse = false) => {
  const entries = Object.entries(files).map(([path, data]) => ({ path, sizeBytes: data.byteLength }));
  return { entries: reverse ? entries.reverse() : entries, readBytes: async (path: string) => files[path] };
};
const cases = () => JSON.parse(readFileSync(new URL('cases.json', fixture), 'utf8'));
async function openPair(id: string) {
  const row = cases().find((entry: any) => entry.id === id);
  expect(row, id).toBeDefined();
  const previousFiles = bytes(row.previous), currentFiles = bytes(row.current);
  const previous = await api.openExplodedPreview(supplier(previousFiles)), current = await api.openExplodedPreview(supplier(currentFiles));
  const nativeText = (side: string) => readFileSync(new URL(row.oracles?.[side] ?? `oracles/${id}.${side}.L5X`, fixture), 'utf8');
  const oracle = api.diffDocuments({ state: 'present', source: nativeText('previous') }, { state: 'present', source: nativeText('current') });
  const records: api.GitPreviewFileChange[] = [
    ...row.expected.projectFiles.map((path: string) => ({ path, status: 'modified' as const })),
    ...row.expected.metadataFiles.map((path: string) => ({ path, status: 'modified' as const })),
  ];
  return { project: id, row, previous, current, previousFiles, currentFiles, oracle, comparison: api.compareExplodedPreviews(previous, current, records) };
}
function pack(payloads: Record<string, string>) {
  const files = bytes(payloads), options = 'RSLogix5000Content/export-options.yaml';
  files['manifest.json'] = encode(JSON.stringify({ schemaVersion: 2, fixture: { testGenerated: true }, source: { path: 'Authored.ACD', sizeBytes: 0, sha256: hash(new Uint8Array()) },
    generator: { helperVersion: 'test', vendorRevision: '923a9675a53637515c8a5088ff7eed41a9b3eb82', formatVersion: 2, configurationSha256: hash(files[options]) },
    files: Object.entries(files).map(([path, data]) => ({ path, sizeBytes: data.byteLength, sha256: hash(data) })) }));
  return files;
}

describe('ordinary two-native comparison corpus contracts', () => {
  it('retains the independently expected controller-description edit in its physical subject', async () => {
    const options = 'schema_version: 2\nserialization_format: Xml\nxml_attribute_per_line: false\nomit_export_date: true\nunsafe_skip_dependency_check: false\n';
    const make = (description: string) => pack({ 'RSLogix5000Content/export-options.yaml': options,
      'RSLogix5000Content/RSLogix5000Content.xml': `<RSLogix5000Content TargetType="Controller" TargetName="C"><Controller Name="C"><Description>${description}</Description></Controller></RSLogix5000Content>` });
    const result = api.compareExplodedPreviews(await api.openExplodedPreview(supplier(make('Before'))), await api.openExplodedPreview(supplier(make('After'))), [
      { path: 'RSLogix5000Content/RSLogix5000Content.xml', status: 'modified' }, { path: 'manifest.json', status: 'modified' },
    ]);
    expect(result.subjects[0].typed?.controllerInfo.changes).toEqual([{ property: 'description', oldValue: 'Before', newValue: 'After' }]);
    expect(result.subjects[0].state).toBe('changed');
    expect(result.subjects.map(subject => subject.file.path)).toEqual(['RSLogix5000Content/RSLogix5000Content.xml']);
    expect(result.metadataFiles.map(file => file.path)).toEqual(['manifest.json']);
  });

  it.each(['rll-contact', 'st-sidecar', 'xml-formatting', 'xml-bom', 'manifest-only', 'sfc-header', 'controller-description'])
    ('matches the entire native typed/coverage graph, byte groups and affected owners for %s', async id => {
      const { assertPreviewComparisonParity } = await harness(), pair = await openPair(id);
      const report = assertPreviewComparisonParity({ ...pair, expected: pair.row.expected });
      expect(report.equal).toBe(true);
      expect(report.digest).toMatch(/^[a-f0-9]{64}$/);
      expect(pair.comparison.subjects.map(subject => subject.file.path)).toEqual(pair.row.expected.projectFiles);
      expect(pair.comparison.metadataFiles.map(file => file.path)).toEqual(pair.row.expected.metadataFiles);
      if (id === 'controller-description') {
        expect(pair.comparison.subjects[0].typed!.controllerInfo.changes).toEqual([{ property: 'description', oldValue: 'Authored controller before', newValue: 'Authored controller after' }]);
      }
    });

  it('self-compares and reverses enumeration against the same native comparison', async () => {
    const { assertPreviewComparisonParity } = await harness(), pair = await openPair('rll-contact');
    const shuffled = await api.openExplodedPreview(supplier(pair.previousFiles, true));
    const source = (pair.oracle.oldRevision as any).source;
    const oracle = api.diffDocuments({ state: 'present', source }, { state: 'present', source });
    for (const current of [pair.previous, shuffled]) {
      const comparison = api.compareExplodedPreviews(pair.previous, current, []);
      expect(assertPreviewComparisonParity({ ...pair, current, currentFiles: pair.previousFiles, oracle, comparison, project: 'self' }).equal).toBe(true);
      expect(comparison.subjects).toEqual([]); expect(comparison.metadataFiles).toEqual([]);
    }
  });

  it.each(['typed field', 'unexpected typed program', 'coverage complete', 'coverage path', 'coverage multiplicity', 'wrong byte group', 'missing manifest', 'wrong source status'])
    ('rejects %s drift with project/field evidence', async mode => {
      const { assertPreviewComparisonParity } = await harness(), pair = await openPair('controller-description');
      const subject: any = { ...pair.comparison.subjects[0] };
      const comparison: any = { ...pair.comparison, subjects: [subject] };
      if (mode === 'typed field') subject.typed = { ...subject.typed, controllerInfo: { changes: subject.typed.controllerInfo.changes.map((row: any) => ({ ...row, newValue: 'wrong' })) } };
      if (mode === 'unexpected typed program') subject.typed = { ...subject.typed, programs: [{ name: 'UnchangedContext' }] };
      if (mode.startsWith('coverage')) {
        subject.coverage = structuredClone(subject.coverage);
        if (mode === 'coverage complete') subject.coverage.complete = true;
        if (mode === 'coverage path') subject.coverage.limits[0].sourcePath = '/wrong';
        if (mode === 'coverage multiplicity') subject.coverage.limits.push(structuredClone(subject.coverage.limits[0]));
      }
      if (mode === 'wrong byte group') { comparison.subjects = []; comparison.metadataFiles = [...comparison.metadataFiles, subject.file]; }
      if (mode === 'missing manifest') comparison.metadataFiles = [];
      if (mode === 'wrong source status') subject.source = { ...subject.source, status: 'identical' };
      expect(() => assertPreviewComparisonParity({ ...pair, comparison, project: 'negative-comparison' })).toThrow(/negative-comparison.*\//s);
    });

  it.each(['missing', 'duplicate', 'wrong message', 'unknown field'])('rejects %s native SOURCE_TEXT_ONLY wrapper-limit evidence', async mode => {
    const { assertPreviewComparisonParity } = await harness(), pair = await openPair('controller-description');
    const coverage = structuredClone(pair.oracle.coverage), index = coverage.limits.findIndex(limit => limit.code === 'SOURCE_TEXT_ONLY');
    expect(index).toBeGreaterThanOrEqual(0);
    if (mode === 'missing') coverage.limits.splice(index, 1);
    if (mode === 'duplicate') coverage.limits.push(structuredClone(coverage.limits[index]));
    if (mode === 'wrong message') coverage.limits[index].message = 'not the known wrapper limit';
    if (mode === 'unknown field') Object.assign(coverage.limits[index], { unknown: true });
    expect(() => assertPreviewComparisonParity({ ...pair, oracle: { ...pair.oracle, coverage }, project: 'bad-wrapper-limit' })).toThrow(/bad-wrapper-limit/);
  });

  it.each(['extra own field', 'trailing hole'])('retains %s in the native coverage array when excluding its known wrapper limit', async mode => {
    const { assertPreviewComparisonParity } = await harness(), pair = await openPair('controller-description');
    const coverage: any = structuredClone(pair.oracle.coverage);
    if (mode === 'extra own field') Object.defineProperty(coverage.limits, 'unknown', { value: true });
    else coverage.limits.length++;
    expect(() => assertPreviewComparisonParity({ ...pair, oracle: { ...pair.oracle, coverage }, project: 'coverage-array' })).toThrow(/coverage-array.*\/coverage\/limits/s);
  });

  it.each(['nonenumerable own value', 'nonenumerable own undefined', 'own symbol', 'array ancestor', 'date ancestor',
    'custom prototype', 'null prototype', 'accessor shape', 'descriptor shape', 'frozen ancestor', 'limits symbol', 'limits descriptor', 'limits prototype', 'limits length descriptor', 'limits accessor', 'nested timing key'])
    ('rejects %s at coverage ancestors without losing evidence during the wrapper adjustment', async mode => {
      const { assertPreviewComparisonParity } = await harness(), pair = await openPair('controller-description');
      let coverage: any = pair.oracle.coverage;
      if (mode === 'nonenumerable own value') Object.defineProperty(coverage, 'unknownEvidence', { value: 'must not disappear' });
      if (mode === 'nonenumerable own undefined') Object.defineProperty(coverage, 'unknownEvidence', { value: undefined });
      if (mode === 'own symbol') Object.defineProperty(coverage, Symbol('unknownEvidence'), { value: true });
      if (mode === 'array ancestor') coverage = Object.assign([], coverage);
      if (mode === 'date ancestor') coverage = Object.assign(new Date(0), coverage);
      if (mode === 'custom prototype') Object.setPrototypeOf(coverage, { unknownInheritedEvidence: true });
      if (mode === 'null prototype') Object.setPrototypeOf(coverage, null);
      if (mode === 'accessor shape') Object.defineProperty(coverage, 'complete', { get: () => false });
      if (mode === 'descriptor shape') Object.defineProperty(coverage, 'complete', { enumerable: false });
      if (mode === 'frozen ancestor') Object.freeze(coverage);
      if (mode === 'limits symbol') Object.defineProperty(coverage.limits, Symbol('unknownEvidence'), { value: true });
      if (mode === 'limits descriptor') Object.defineProperty(coverage.limits, '0', { writable: false });
      if (mode === 'limits prototype') Object.setPrototypeOf(coverage.limits, Object.create(Array.prototype));
      if (mode === 'limits length descriptor') Object.defineProperty(coverage.limits, 'length', { writable: false });
      if (mode === 'limits accessor') { const limits = coverage.limits; Object.defineProperty(coverage, 'limits', { get: () => limits }); }
      if (mode === 'nested timing key') Object.defineProperty(coverage, 'parseTimeMs', { value: 7 });
      expect(() => assertPreviewComparisonParity({ ...pair, oracle: { ...pair.oracle, coverage }, project: 'coverage-ancestor' })).toThrow(/coverage-ancestor.*\/coverage/s);
    });

  it('compares frozen coverage without mutating either original object or its limits', async () => {
    const { assertPreviewComparisonParity } = await harness(), pair = await openPair('controller-description');
    Object.freeze(pair.oracle.coverage); Object.freeze(pair.oracle.coverage.limits);
    Object.freeze(pair.comparison.subjects[0].coverage); Object.freeze(pair.comparison.subjects[0].coverage.limits);
    const before = Object.getOwnPropertyDescriptors(pair.oracle.coverage), limits = Object.getOwnPropertyDescriptors(pair.oracle.coverage.limits);
    expect(assertPreviewComparisonParity(pair).equal).toBe(true);
    expect(Object.getOwnPropertyDescriptors(pair.oracle.coverage)).toEqual(before);
    expect(Object.getOwnPropertyDescriptors(pair.oracle.coverage.limits)).toEqual(limits);
  });

  it.each(['accessor', 'prototype', 'frozen'])('rejects changed %s shape on the exact native limit being removed', async mode => {
    const { assertPreviewComparisonParity } = await harness(), pair = await openPair('controller-description');
    const limit = pair.oracle.coverage.limits[1];
    if (mode === 'accessor') Object.defineProperty(limit, 'code', { get: () => 'SOURCE_TEXT_ONLY' });
    if (mode === 'prototype') Object.setPrototypeOf(limit, { unknownInheritedEvidence: true });
    if (mode === 'frozen') Object.freeze(limit);
    expect(() => assertPreviewComparisonParity({ ...pair, project: 'exact-known-limit' })).toThrow(/exact-known-limit.*\/coverage/s);
  });

  it('does not skip a limits transformation when enclosing coverage identities are shared', async () => {
    const { assertPreviewComparisonParity } = await harness(), pair = await openPair('controller-description');
    const comparison = { ...pair.comparison, subjects: [{ ...pair.comparison.subjects[0], coverage: pair.oracle.coverage }] };
    expect(() => assertPreviewComparisonParity({ ...pair, comparison, project: 'shared-coverage' })).toThrow(/shared-coverage.*\/coverage/s);
  });

  it('preserves the existing private symbol boundary for typed models', async () => {
    const { assertPreviewComparisonParity } = await harness(), pair = await openPair('rll-contact');
    Object.defineProperty(pair.comparison.subjects[0].routines[0].current!.routine.data, Symbol('private-parser-origin'), { value: 'physical-only' });
    expect(assertPreviewComparisonParity(pair).equal).toBe(true);
  });

  it.each(['wrong owner', 'cloned wrapper', 'missing affected', 'wrong XML location', 'wrong ST optional shape'])('rejects %s in affected-routine/source evidence', async mode => {
    const { assertPreviewComparisonParity } = await harness(), pair = await openPair(mode === 'wrong ST optional shape' ? 'st-sidecar' : 'rll-contact');
    const subject: any = { ...pair.comparison.subjects[0], routines: [...pair.comparison.subjects[0].routines] };
    const comparison: any = { ...pair.comparison, subjects: [subject] };
    expect(subject.routines).toHaveLength(1);
    const focus = subject.routines[0];
    if (mode === 'wrong owner') subject.routines[0] = { ...focus, current: { ...focus.current, owner: { ...focus.current.owner, id: '/wrong-owner' } } };
    if (mode === 'cloned wrapper') subject.routines[0] = { ...focus, current: { ...focus.current, routine: { ...focus.current.routine } } };
    if (mode === 'missing affected') subject.routines = [];
    let current: any = pair.current;
    if (mode === 'wrong XML location' || mode === 'wrong ST optional shape') current = { ...pair.current, resolveSource(query: any) {
      const locations = pair.current.resolveSource(query);
      if (mode === 'wrong XML location' && query === focus.current.routine.id) return locations.map(origin => ({ ...origin, logicalPath: '/wrong' }));
      if (mode === 'wrong ST optional shape' && typeof query === 'object') return locations.map(origin => ({ ...origin, onlineEditType: '' }));
      return locations;
    } };
    expect(() => assertPreviewComparisonParity({ ...pair, current, comparison, expected: pair.row.expected, project: 'bad-affected' })).toThrow(/bad-affected/);
  });

  it('rejects corrupted SFC models embedded in the retained typed delta', async () => {
    const { assertPreviewComparisonParity } = await harness(), pair = await openPair('sfc-header');
    const typed: any = pair.comparison.subjects[0].typed, program = typed.programs[0], diff = program.routineDiffs[0];
    const newRoutine = { ...diff.newRoutine, rawSource: { ...diff.newRoutine.rawSource, startOffset: diff.newRoutine.rawSource.startOffset + 1 } };
    const comparison: any = { ...pair.comparison, subjects: [{ ...pair.comparison.subjects[0], typed: { ...typed, programs: [{ ...program,
      newProgram: { ...program.newProgram, routines: program.newProgram.routines.map((routine: any) => routine === diff.newRoutine ? newRoutine : routine) } }] } }] };
    expect(() => assertPreviewComparisonParity({ ...pair, comparison, project: 'retained-sfc' })).toThrow(/retained-sfc.*\//s);
  });

  it('fails explicit comparison CLI invocations for missing arguments or wrong pins', () => {
    const script = new URL('../../scripts/exploded-preview-comparison-corpus.mjs', import.meta.url).pathname;
    const missing = spawnSync(process.execPath, [script], { encoding: 'utf8' });
    expect(missing.status).toBe(1); expect(missing.stderr).toContain('Explicit comparison corpus mode requires');
    const wrong = spawnSync(process.execPath, [script, '--samples-root', new URL('../..', import.meta.url).pathname,
      '--producer-root', '.', '--vendor-assembly-dir', '.', '--output', '/tmp/not-written-comparison-evidence'], { encoding: 'utf8' });
    expect(wrong.status).toBe(1); expect(wrong.stderr).toMatch(/samples: expected a91dbe8/);
  });

  it('computes independent added/removed/modified byte pairs with only manifest and attributes as metadata', async () => {
    const { expectedByteChanges } = await harness();
    const old = { 'manifest.json': encode('old'), '.gitattributes': encode('same'), 'RSLogix5000Content/export-options.yaml': encode('old'), 'RSLogix5000Content/Old.xml': encode('removed'), 'RSLogix5000Content/Controller.xml': encode('old') };
    const next = { 'manifest.json': encode('new'), '.gitattributes': encode('same'), 'RSLogix5000Content/export-options.yaml': encode('new'), 'RSLogix5000Content/New.xml': encode('added'), 'RSLogix5000Content/Controller.xml': encode('new') };
    const result = expectedByteChanges(old, next);
    expect(result.projectFiles.map((row: any) => [row.path, row.kind])).toEqual([['RSLogix5000Content/Controller.xml', 'modified'], ['RSLogix5000Content/New.xml', 'added'], ['RSLogix5000Content/Old.xml', 'removed'], ['RSLogix5000Content/export-options.yaml', 'modified']]);
    expect(result.metadataFiles.map((row: any) => row.path)).toEqual(['manifest.json']);
    expect(result.projectFiles[1].previous).toEqual({ state: 'absent' });
    expect(result.projectFiles[2].current).toEqual({ state: 'absent' });
  });

  it('splices only direct Description text while retaining its attributes, comments, surrounding XML and BOM', async () => {
    const { editControllerDescription } = await harness();
    const options = 'schema_version: 2\nserialization_format: Xml\nxml_attribute_per_line: false\nomit_export_date: true\nunsafe_skip_dependency_check: false\n';
    const original = '\uFEFF<?xml version="1.0" encoding="utf-8"?>\r\n<RSLogix5000Content TargetType="Controller" TargetName="C"><Controller Name="C"><Description Marker="keep"><!-- keep <![CDATA[ literal -->Before<?keep processing?></Description><Vendor Unknown="keep"/></Controller></RSLogix5000Content>';
    const files = pack({ 'RSLogix5000Content/export-options.yaml': options, 'RSLogix5000Content/RSLogix5000Content.xml': original });
    const edited = editControllerDescription(files);
    const result = new TextDecoder('utf-8', { ignoreBOM: true }).decode(edited['RSLogix5000Content/RSLogix5000Content.xml']);
    expect(result).toBe(original.replace('Before', '<![CDATA[Comparison corpus authored controller description revision.]]>'));
  });

  it('creates an independent inventory-valid controller-description revision and independent disk copies', async () => {
    const { editControllerDescription, copyPreviewRevision } = await harness(), pair = await openPair('controller-description');
    const before = Object.fromEntries(Object.entries(pair.previousFiles).map(([path, data]) => [path, new Uint8Array(data)]));
    const revision = editControllerDescription(pair.previousFiles);
    const opened = await api.openExplodedPreview(supplier(revision));
    expect(opened.integrity.status).toBe('valid'); expect(opened.parseResult.success).toBe(true);
    expect(pair.previousFiles).toEqual(before);
    for (const path of Object.keys(before)) expect(revision[path]).not.toBe(pair.previousFiles[path]);
    const result = api.compareExplodedPreviews(pair.previous, opened, [
      { path: 'RSLogix5000Content/RSLogix5000Content.xml', status: 'modified' }, { path: 'manifest.json', status: 'modified' },
    ]);
    expect(result.subjects[0].typed!.controllerInfo.changes).toEqual([{ property: 'description', oldValue: 'Authored controller before', newValue: 'Comparison corpus authored controller description revision.' }]);
    expect(result.subjects[0].state).toBe('changed');
    const directory = mkdtempSync(join(tmpdir(), 'independent-preview-pair-'));
    try {
      const input = join(directory, 'input'), output = join(directory, 'copy'); mkdirSync(input);
      writeFileSync(join(input, 'one.xml'), encode('before'));
      copyPreviewRevision(input, output);
      expect(statSync(join(output, 'one.xml')).ino).not.toBe(statSync(join(input, 'one.xml')).ino);
      writeFileSync(join(output, 'one.xml'), encode('after'));
      expect(readFileSync(join(input, 'one.xml'), 'utf8')).toBe('before');
    } finally { rmSync(directory, { recursive: true, force: true }); }
  });
});
