import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { compareExplodedPreviews, diffDocuments, openExplodedPreview, parseDocumentString, type GitPreviewFileChange } from '../../src';
import { diffParsedDocuments } from '../../src/diff/diffParsedDocuments';
import { openedPreviewStates } from '../../src/parsers/exploded-preview/open-exploded-preview';
import cases from '../fixtures/exploded-preview/native-values/cases.json';

const folder = new URL('../fixtures/exploded-preview/native-values/', import.meta.url);
const harnessPath = new URL('../../scripts/exploded-preview-corpus.mjs', import.meta.url).href;
const encode = (text: string) => new TextEncoder().encode(text);
const hash = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
const caseOf = (id: string) => cases.find(row => row.id === id)!;
const native = (id: string) => readFileSync(new URL(`oracles/${id}.L5X`, folder), 'utf8');
const aoiFile = 'RSLogix5000Content/AddOnInstructionDefinitions/Protected/Protected.xml';
const programFile = 'RSLogix5000Content/Programs/P/P.xml';
const skeleton = 'RSLogix5000Content/RSLogix5000Content.xml';
const decodedRoutine = '<Routine Name="Protected" Type="RLL"><RLLContent><Rung Number="0" Type="N"><Text><![CDATA[NOP();]]></Text></Rung></RLLContent></Routine>';
function pack(files: Record<string, string>) {
  const bytes = Object.fromEntries(Object.entries(files).map(([path, text]) => [path, encode(text)]));
  bytes['manifest.json'] = encode(JSON.stringify({ schemaVersion: 2, fixture: { testGenerated: true }, source: { path: 'Authored.ACD', sizeBytes: 0, sha256: hash(new Uint8Array()) },
    generator: { helperVersion: 'test', vendorRevision: '923a9675a53637515c8a5088ff7eed41a9b3eb82', formatVersion: 2,
      configurationSha256: hash(bytes['RSLogix5000Content/export-options.yaml']) },
    files: Object.entries(bytes).map(([path, data]) => ({ path, sizeBytes: data.byteLength, sha256: hash(data) })) }));
  return { bytes, source: { entries: Object.entries(bytes).map(([path, data]) => ({ path, sizeBytes: data.byteLength })), readBytes: async (path: string) => bytes[path] } };
}
function gitFiles(previous: Record<string, Uint8Array>, current: Record<string, Uint8Array>): GitPreviewFileChange[] {
  return [...new Set([...Object.keys(previous), ...Object.keys(current)])].sort().flatMap(path => {
    const old = previous[path], next = current[path];
    if (old && next && old.byteLength === next.byteLength && old.every((value, index) => value === next[index])) return [];
    return [{ path, status: old ? next ? 'modified' as const : 'removed' as const : 'added' as const }];
  });
}
const parsedPair = (previous: Awaited<ReturnType<typeof openExplodedPreview>>, current: Awaited<ReturnType<typeof openExplodedPreview>>) =>
  diffParsedDocuments({ state: 'present', parseResult: previous.parseResult }, { state: 'present', parseResult: current.parseResult });
const sourceTextLimit = { code: 'SOURCE_TEXT_ONLY', message: 'Original source comparison preserves decoded text. It does not compare bytes, decode protected content or certify project equivalence.' };
function coreOracle(oracle: ReturnType<typeof diffDocuments>) {
  // Only the known single-file wrapper limit differs from parsed comparisons.
  expect(oracle.coverage.limits[1]).toStrictEqual(sourceTextLimit);
  expect(oracle.coverage.limits.filter(limit => limit.code === 'SOURCE_TEXT_ONLY')).toHaveLength(1);
  return { typed: oracle.typed, coverage: { ...oracle.coverage,
    limits: [...oracle.coverage.limits.slice(0, 1), ...oracle.coverage.limits.slice(2)] } };
}

function physical(revision: Awaited<ReturnType<typeof openExplodedPreview>>, row: ReturnType<typeof caseOf>, variant: 'files' | 'literalFiles') {
  const assembly = openedPreviewStates.get(revision)!.assembly!;
  for (const opaque of row.physicalOpaque ?? []) {
    const attributes = variant === 'files' ? opaque.attributes : opaque.literalAttributes;
    const payload = variant === 'files' ? opaque.payload : opaque.literalPayload;
    expect(revision.parseResult.data!.encodedData).toContainEqual(expect.objectContaining({ sourcePath: opaque.logicalPath, attributes, payload }));
    expect(assembly.files.get(opaque.filePath)!.encodedData).toContainEqual(expect.objectContaining({ attributes, payload }));
    expect(revision.resolveSource(opaque.logicalPath)[0]).toMatchObject({ filePath: opaque.filePath, sourcePath: opaque.sourcePath, derived: false });
    expect(revision.parseResult.data!.sourceElements!.find(header => header.sourcePath === opaque.logicalPath))
      .toMatchObject({ name: 'EncodedData', attributes: { Name: 'Protected', EncodedType: 'Routine' } });
  }
  if (variant === 'files') for (const expected of row.physicalAttributes) {
    const header = assembly.files.get(expected.filePath)!.sourceElements.find(item => item.sourcePath === expected.sourcePath)!;
    expect(header.attributes[expected.attribute]).toBe(expected.value);
    const [node, origin] = [...assembly.origins].find(([, item]) => item.path === expected.filePath && item.sourceElement === header)!;
    expect(origin.sourceElement).toBe(header);
    expect((node[':@'] as Record<string, unknown>)[`@_${expected.attribute}`]).toBe(expected.value);
  }
  for (const [path, text] of Object.entries(row[variant])) expect(revision.readRaw(path)).toEqual(encode(text));
}

describe('logical opaque identity without rewriting physical captures', () => {
  it.each(['opaque-wrapper-values', 'opaque-identity-values'].flatMap(id =>
    (['files', 'literalFiles'] as const).flatMap(variant => [false, true].map(reverse => ({ id, variant, reverse })))))
    ('matches the whole native typed/coverage graph for $id/$variant reverse=$reverse', async ({ id, variant, reverse }) => {
      const { assertDocumentParity, expectedByteChanges } = await import(/* @vite-ignore */ harnessPath);
      const oldCase = caseOf(id), newCase = caseOf('decoded-opaque-identity');
      const oldInput = pack(oldCase[variant]), newInput = pack(newCase[variant]);
      const oldRevision = await openExplodedPreview(oldInput.source), newRevision = await openExplodedPreview(newInput.source);
      for (const revision of [oldRevision, newRevision]) {
        expect(revision.integrity.status).toBe('valid');
        expect(revision.diagnostics).toEqual([]);
        expect(revision.parseResult.success).toBe(true);
      }
      const captures = JSON.stringify([oldRevision.parseResult.data!.encodedData, newRevision.parseResult.data!.encodedData]);
      const [previous, current] = reverse ? [newRevision, oldRevision] : [oldRevision, newRevision];
      const [oldNative, newNative] = reverse ? [native('decoded-opaque-identity'), native(id)] : [native(id), native('decoded-opaque-identity')];
      const oracle = diffDocuments({ state: 'present', source: oldNative }, { state: 'present', source: newNative });
      const whole = parsedPair(previous, current);
      expect(assertDocumentParity(whole, coreOracle(oracle), `${id}/${variant}/${reverse}`).equal).toBe(true);
      expect(whole.typed!.summary.totalChanges).toBe(0);
      expect(whole.typed!.programs).toEqual([]);
      expect(whole.typed!.aois).toEqual([]);
      expect(whole.typed!.summary.rungs).toEqual({ added: 0, removed: 0, modified: 0 });
      const records = reverse ? gitFiles(newInput.bytes, oldInput.bytes) : gitFiles(oldInput.bytes, newInput.bytes);
      const comparison = compareExplodedPreviews(previous, current, records);
      expect(comparison.subjects.map(subject => subject.file)).toEqual(records.filter(record => record.path !== 'manifest.json'));
      for (const subject of comparison.subjects) {
        expect(subject.routines).toEqual([]);
        if (subject.typed) {
          expect(subject.typed.programs).toEqual([]);
          expect(subject.typed.aois).toEqual([]);
        }
      }
      expect(comparison.subjects.find(subject => subject.file.path === aoiFile)!.coverage.limits).toContainEqual(expect.objectContaining({ code: 'UNAVAILABLE_RESOURCE_CONTENT', revision: reverse ? 'current' : 'previous',
        message: 'Decoded comparison is unavailable for encoded Routine Protected. Use Raw to inspect the payload.' }));
      const expected = reverse ? expectedByteChanges(newInput.bytes, oldInput.bytes) : expectedByteChanges(oldInput.bytes, newInput.bytes);
      expect(comparison.subjects.map(subject => ({ path: subject.file.path, kind: subject.file.status,
        previous: subject.previous.evidence, current: subject.current.evidence }))).toEqual(expected.projectFiles);
      expect(comparison.subjects.every(subject => subject.source.status === 'different' && subject.source.fidelity === 'bytes')).toBe(true);
      expect(comparison.metadataFiles).toEqual(expected.metadataFiles.map((file: { path: string; kind: string }) => ({ path: file.path, status: file.kind })));
      expect(comparison.diagnostics).toEqual(expected.diagnostics);
      expect(expected.unavailable).toEqual([]);
      physical(oldRevision, oldCase, variant); physical(newRevision, newCase, variant);
      expect(JSON.stringify([oldRevision.parseResult.data!.encodedData, newRevision.parseResult.data!.encodedData])).toBe(captures);
    });

  it.each(['opaque-target-name-use', 'opaque-target-name-type-use'])('selects the exact native protected target and roles for %s', async id => {
    const { assertDocumentParity } = await import(/* @vite-ignore */ harnessPath);
    const row = caseOf(id);
    const oracle = diffDocuments({ state: 'present', source: native(id) }, { state: 'present', source: native(id) });
    const parsed = parseDocumentString(native(id), 'l5x');
    expect(parsed.success).toBe(true);
    for (const variant of ['files', 'literalFiles'] as const) {
      const revision = await openExplodedPreview(pack(row[variant]).source);
      expect(revision.integrity.status).toBe('valid');
      expect(revision.diagnostics).toEqual([]);
      expect(revision.parseResult.success).toBe(true);
      expect(revision.parseResult.data!.targetIds).toEqual(parsed.data!.targetIds);
      expect(revision.parseResult.data!.resources.map(resource => ({ id: resource.id, role: resource.role })))
        .toEqual(parsed.data!.resources.map(resource => ({ id: resource.id, role: resource.role })));
      const target = revision.parseResult.data!.targetIds[0];
      expect(revision.parseResult.data!.sourceElements!.find(header => header.sourcePath === target))
        .toMatchObject({ name: 'EncodedData', attributes: { Name: 'Protected', EncodedType: 'Routine', Use: 'Target' } });
      expect(target).toContain('/AddOnInstructionDefinitions[1]/AddOnInstructionDefinition[2]/Routines[1]/EncodedData[1]');
      expect(assertDocumentParity(parsedPair(revision, revision), coreOracle(oracle), id).equal).toBe(true);
      const comparison = compareExplodedPreviews(revision, revision, [{ path: aoiFile, status: 'modified' }]);
      expect(comparison.subjects).toHaveLength(1);
      expect(comparison.subjects[0]).toMatchObject({ state: 'unavailable', source: { status: 'identical' }, routines: [] });
      expect(comparison.subjects[0].typed).toBeUndefined();
      expect(comparison.subjects[0].coverage.limits).toContainEqual(expect.objectContaining({ code: 'OPAQUE_EXPORT_TARGET' }));
      physical(revision, row, variant);
    }
  });

  it.each([false, true])('retains real unrelated-name and other-owner routine changes reverse=%s', async reverse => {
    const oldFiles = caseOf('opaque-identity-values').files;
    const newFiles = { ...caseOf('decoded-opaque-identity').files };
    newFiles[aoiFile] = newFiles[aoiFile].replace('<Routine Name="Protected"', '<Routine Name="Different"');
    newFiles[programFile] = newFiles[programFile].replace('<Routines/>', `<Routines>${decodedRoutine}</Routines>`);
    newFiles[skeleton] = newFiles[skeleton].replace('<Routines/>', `<Routines>${decodedRoutine}</Routines>`);
    const oldRevision = await openExplodedPreview(pack(oldFiles).source), newRevision = await openExplodedPreview(pack(newFiles).source);
    expect(oldRevision.diagnostics).toEqual([]); expect(newRevision.diagnostics).toEqual([]);
    const records = [programFile, skeleton, aoiFile].map(path => ({ path, status: 'modified' as const }));
    const comparison = reverse ? compareExplodedPreviews(newRevision, oldRevision, records) : compareExplodedPreviews(oldRevision, newRevision, records);
    const kind = reverse ? 'removed' : 'added';
    expect(comparison.subjects.map(subject => subject.file)).toEqual(records);
    expect(comparison.subjects.flatMap(subject => subject.routines).map(focus => {
      const side = reverse ? focus.previous! : focus.current!;
      return { ownerKind: side.owner.kind, owner: side.owner.data.name, name: focus.diff.name, kind: focus.diff.kind };
    })).toEqual([
      { ownerKind: 'program', owner: 'P', name: 'Protected', kind },
      { ownerKind: 'aoi', owner: 'InlineAoi', name: 'Protected', kind },
      { ownerKind: 'aoi', owner: 'OpaqueOwner', name: 'Different', kind },
    ]);
  });

  it.each(['absent', 'undefined', 'null', 'empty', 'unrelated header'])('keeps captured-attribute fallback for legacy/synthetic %s headers', mode => {
    const oldResult = parseDocumentString(native('opaque-identity-values'), 'l5x');
    const newResult = parseDocumentString(native('decoded-opaque-identity'), 'l5x');
    if (mode === 'absent') delete oldResult.data!.sourceElements;
    if (mode === 'undefined') oldResult.data!.sourceElements = undefined;
    if (mode === 'null') (oldResult.data as any).sourceElements = null;
    if (mode === 'empty') oldResult.data!.sourceElements = [];
    if (mode === 'unrelated header') for (const header of oldResult.data!.sourceElements!) if (header.name === 'EncodedData') header.name = 'Future';
    for (const [previous, current] of [[oldResult, newResult], [newResult, oldResult]]) {
      const comparison = diffParsedDocuments({ state: 'present', parseResult: previous }, { state: 'present', parseResult: current });
      expect(comparison.typed!.summary.totalChanges).toBe(0);
      expect(comparison.typed!.aois).toEqual([]);
      expect(comparison.coverage.limits).toContainEqual(expect.objectContaining({ code: 'UNAVAILABLE_RESOURCE_CONTENT',
        message: 'Decoded comparison is unavailable for encoded Routine Protected. Use Raw to inspect the payload.' }));
    }
  });

  it.each(['missing name', 'missing type'])('uses the entire authoritative logical dictionary with %s', mode => {
    const oldResult = parseDocumentString(native('opaque-identity-values'), 'l5x');
    const newResult = parseDocumentString(native('decoded-opaque-identity'), 'l5x');
    const encoded = oldResult.data!.encodedData.find(item => item.containerPath.endsWith('/Routines[1]'))!;
    const header = oldResult.data!.sourceElements!.find(item => item.sourcePath === encoded.sourcePath)!;
    if (mode === 'missing name') { delete header.attributes.Name; encoded.attributes.Name = 'Different physical spelling'; }
    else delete header.attributes.EncodedType;
    const before = JSON.stringify(encoded);
    const comparison = diffParsedDocuments({ state: 'present', parseResult: oldResult }, { state: 'present', parseResult: newResult });
    if (mode === 'missing name') {
      expect(comparison.typed!.aois).toEqual([]);
      expect(comparison.coverage.limits).toContainEqual(expect.objectContaining({ message: 'Decoded comparison is unavailable for encoded Routine . Use Raw to inspect the payload.' }));
    } else {
      expect(comparison.typed!.aois).toMatchObject([{ name: 'OpaqueOwner', routineDiffs: [{ name: 'Protected', kind: 'added' }] }]);
      expect(comparison.coverage.limits).toContainEqual(expect.objectContaining({ message: 'Decoded comparison is unavailable for encoded content Protected. Use Raw to inspect the payload.' }));
    }
    expect(JSON.stringify(encoded)).toBe(before);
  });
});
