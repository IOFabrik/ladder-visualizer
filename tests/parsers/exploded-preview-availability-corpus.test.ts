import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { openExplodedPreview, type ExplodedPreviewRevision, type PlcResource, type PreviewSource } from '../../src';

// Opt-in source-backed library acceptance. The private manifest and all project
// bodies remain outside this repository. Expectations come from direct XML,
// sidecar bytes, committed blob identities, and original ACD hashes.
interface FileEvidence { path: string; sizeBytes: number; sha256: string }
interface SourceElement { tag: string; attributes: Record<string, string> }
interface Selected extends FileEvidence {
  rootTag: string;
  ownerKind: 'program' | 'aoi';
  ownerName: string;
  elementName: string;
  elementType: string | null;
  ownerDescriptorPath?: string;
  expectations: {
    rungs?: Array<{ sourceOrdinal: number; authoredNumber: string | null; textSha256: string }>;
    sidecar?: FileEvidence;
    normalizedStTextSha256?: string;
    lineNumbers?: number[];
    rawElementSha256?: string;
    rawElementStartOffset?: number;
    rawElementEndOffset?: number;
    sheets?: Array<{ number: string; elements: SourceElement[]; connections: SourceElement[] }>;
    parameters?: Array<Record<string, string>>;
    localTags?: Array<Record<string, string>>;
  };
}
interface CorpusCase {
  name: string;
  repository: string;
  commit: string;
  preview: string;
  manifestSha256: string;
  sourcePath: string;
  manifestSource: { path: string; sizeBytes: number; sha256: string };
  profile: { SoftwareRevision: string };
  selected: Selected[];
  rootPath: string;
  faultRoutine: string;
  faultStRoutine: string | null;
  missingDefinition?: { path: string; name: string; callerPath: string; invocationId: string };
}
interface Manifest {
  schemaVersion: number;
  source: CorpusCase['manifestSource'];
  generator: Record<string, unknown>;
  files: FileEvidence[];
}
const manifestPath = process.env.LADDER_AVAILABILITY_CORPUS;
const cases = manifestPath ? (JSON.parse(readFileSync(manifestPath, 'utf8')) as { cases: CorpusCase[] }).cases : [];
const encode = (value: string) => new TextEncoder().encode(value);
const hash = (value: Uint8Array | string) => createHash('sha256').update(value).digest('hex');
const decode = (value: Uint8Array) => new TextDecoder().decode(value);
const routineResource = (value: PlcResource): value is Extract<PlcResource, { kind: 'routine' }> => value.kind === 'routine';

function capture(test: CorpusCase): Map<string, Uint8Array> {
  const manifestBytes = new Uint8Array(readFileSync(join(test.preview, 'manifest.json')));
  expect(hash(manifestBytes)).toBe(test.manifestSha256);
  const manifest = JSON.parse(decode(manifestBytes)) as Manifest;
  const actualSource = readFileSync(test.sourcePath);
  expect(hash(actualSource)).toBe(test.manifestSource.sha256);
  expect(actualSource.byteLength).toBe(test.manifestSource.sizeBytes);
  const files = new Map<string, Uint8Array>([['manifest.json', manifestBytes]]);
  for (const entry of manifest.files) {
    const bytes = new Uint8Array(readFileSync(join(test.preview, entry.path)));
    expect(hash(bytes)).toBe(entry.sha256);
    expect(bytes.byteLength).toBe(entry.sizeBytes);
    files.set(entry.path, bytes);
  }
  return files;
}

function supplier(files: Map<string, Uint8Array>, unreadable?: string): PreviewSource {
  return { entries: [...files].map(([path, bytes]) => ({ path, sizeBytes: bytes.byteLength })),
    async readBytes(path) {
      if (path === unreadable) throw new Error('Controlled unreadable corpus copy');
      return files.get(path)!;
    } };
}

function controlledManifest(files: Map<string, Uint8Array>, label: string): void {
  const original = JSON.parse(decode(files.get('manifest.json')!)) as Manifest;
  // These are controlled parser tests, not a claim that Studio generated a
  // damaged project or that the modified bytes retain the original signature.
  files.set('manifest.json', encode(JSON.stringify({ schemaVersion: original.schemaVersion,
    fixture: { testGenerated: true, controlledMutation: label, baselineSource: original.source },
    source: { path: 'ControlledCopy.ACD', sizeBytes: 0, sha256: hash(new Uint8Array()) },
    generator: { ...original.generator, helperVersion: 'controlled-corpus-mutation' },
    files: [...files].filter(([path]) => path !== 'manifest.json').map(([path, bytes]) => ({ path, sizeBytes: bytes.byteLength, sha256: hash(bytes) })),
  })));
}

function selectedRoutine(revision: ExplodedPreviewRevision, item: Selected) {
  const routine = revision.ownersOf(item.path).filter(routineResource).find(resource => resource.data.name === item.elementName);
  expect(routine !== undefined).toBe(true);
  return routine!;
}

function assertHealthy(revision: ExplodedPreviewRevision, test: CorpusCase, excluded = new Set<string>()): void {
  expect(revision.parseResult.success).toBe(true);
  expect(revision.parseResult.context?.rll?.softwareRevision).toBe(test.profile.SoftwareRevision);
  for (const item of test.selected.filter(item => item.rootTag === 'Routine'
    && ['RLL', 'ST', 'FBD'].includes(item.elementType ?? '') && !excluded.has(item.path))) {
    const state = revision.availability.find(file => file.path === item.path)?.state;
    expect(state === 'available' || state === 'partial').toBe(true);
    const resource = selectedRoutine(revision, item);
    expect(resource.data.type).toBe(item.elementType);
    const owner = revision.parseResult.data?.resources.find(candidate => candidate.id === resource.ownerId);
    expect(owner?.kind).toBe(item.ownerKind);
    expect(owner && 'name' in owner.data ? owner.data.name : undefined).toBe(item.ownerName);
    expect(revision.resolveSource(resource.id).some(origin => origin.filePath === item.path)).toBe(true);
    if (item.elementType === 'RLL') {
      expect(resource.data.rungs.map(rung => ({ number: rung.number, textSha256: hash(rung.raw) }))).toEqual(
        item.expectations.rungs?.map(rung => ({ number: rung.authoredNumber === null ? rung.sourceOrdinal : Number(rung.authoredNumber), textSha256: rung.textSha256 })));
    } else if (item.elementType === 'ST') {
      expect(hash((resource.data.stContent ?? []).map(line => line.text).join('\n'))).toBe(item.expectations.normalizedStTextSha256);
      expect(resource.data.stContent?.map(line => line.number)).toEqual(item.expectations.lineNumbers);
      expect(revision.resolveSource({ resourceId: resource.id, field: 'stContent.0.text' }).some(origin =>
        origin.filePath === item.expectations.sidecar?.path && origin.kind === 'structured-text' && origin.line === 1)).toBe(true);
    } else {
      const actual = resource.data.fbd?.sheets.flatMap(sheet => sheet.elements.map(element => ({
        id: 'id' in element ? element.id : undefined, kind: element.kind,
        instruction: 'instruction' in element ? element.instruction : undefined,
        name: 'name' in element ? element.name : undefined,
        operand: 'operand' in element ? element.operand : undefined,
      })));
      const expected = item.expectations.sheets?.flatMap(sheet => sheet.elements.map(element => ({
        id: element.attributes.ID,
        kind: element.tag === 'Block' ? 'block' : element.tag === 'AddOnInstruction' ? 'add-on-instruction'
          : element.tag === 'IRef' || element.tag === 'ORef' ? 'reference' : undefined,
        instruction: element.tag === 'Block' ? element.attributes.Type : undefined,
        name: element.tag === 'AddOnInstruction' ? element.attributes.Name : undefined,
        operand: element.attributes.Operand,
      })));
      expect(actual).toEqual(expected);
    }
  }
}

function assertOriginals(revision: ExplodedPreviewRevision, files: Map<string, Uint8Array>, unreadable?: string): void {
  for (const [path, bytes] of files) {
    const raw = revision.readRaw(path);
    if (path === unreadable) expect(raw).toBeUndefined();
    else expect(raw === undefined ? undefined : hash(raw)).toBe(hash(bytes));
  }
}

describe.skipIf(!manifestPath)('opt-in real eager availability corpus', () => {
  it('requires independently verified complete sources from both corpora', () => {
    expect(cases.some(test => test.repository === 'IOFabrik/AB-samples')).toBe(true);
    expect(cases.some(test => test.repository === 'nikteworks/proj_1-studio5000')).toBe(true);
    expect(cases.every(test => /^[0-9a-f]{40}$/.test(test.commit))).toBe(true);
  });

  it.each(cases)('retains complete healthy context and exact originals for unmodified corpus %#', async test => {
    const files = capture(test);
    const revision = await openExplodedPreview(supplier(files));
    expect(revision.integrity.status).toBe('valid');
    assertHealthy(revision, test);
    assertOriginals(revision, files);
    for (const item of test.selected.filter(item => item.rootTag === 'AddOnInstructionDefinition')) {
      const owner = revision.ownersOf(item.path).find(resource => resource.kind === 'aoi' && resource.data.name === item.elementName);
      expect(owner?.kind).toBe('aoi');
      if (owner?.kind !== 'aoi') throw new Error('The original AOI definition lost its owner.');
      expect(owner.data.parameters.map(parameter => parameter.name)).toEqual(item.expectations.parameters?.map(parameter => parameter.Name));
      expect(owner.data.localTags.map(tag => tag.name)).toEqual(item.expectations.localTags?.map(tag => tag.Name));
    }
    for (const item of test.selected.filter(item => item.elementType === 'SFC')) {
      const routine = selectedRoutine(revision, item);
      expect(revision.availability.find(file => file.path === item.path)?.state).toBe('partial');
      expect(revision.availability.find(file => file.path === item.path)?.diagnostics.some(issue => issue.code === 'PREVIEW_RAW_ROUTINE_CONTENT')).toBe(true);
      expect(hash(routine.data.rawSource?.text ?? '')).toBe(item.expectations.rawElementSha256);
      expect(routine.data.rawSource?.startOffset).toBe(item.expectations.rawElementStartOffset);
      expect(routine.data.rawSource?.endOffset).toBe(item.expectations.rawElementEndOffset);
    }
  }, 30_000);

  const mutationCases = cases.filter(test => test.repository.startsWith('nikteworks/')
    || test.selected.some(item => item.elementType === 'SFC'));
  it.each(mutationCases)('isolates a controlled malformed routine in complete corpus %#', async test => {
    const files = capture(test);
    files.set(test.faultRoutine, encode('<Routine><RLLContent>'));
    controlledManifest(files, 'one routine truncated in memory');
    const revision = await openExplodedPreview(supplier(files));
    assertHealthy(revision, test, new Set([test.faultRoutine]));
    expect(revision.availability.find(file => file.path === test.faultRoutine)?.state).toBe('unavailable');
    expect(revision.ownersOf(test.faultRoutine).filter(routineResource).length).toBe(0);
    assertOriginals(revision, files);
  }, 30_000);

  it.each(mutationCases)('isolates a controlled unreadable routine in complete corpus %#', async test => {
    const files = capture(test);
    const revision = await openExplodedPreview(supplier(files, test.faultRoutine));
    assertHealthy(revision, test, new Set([test.faultRoutine]));
    expect(revision.availability.find(file => file.path === test.faultRoutine)?.state).toBe('unavailable');
    assertOriginals(revision, files, test.faultRoutine);
  }, 30_000);

  it.each(mutationCases)('keeps a controlled missing ST sidecar unknown in complete corpus %#', async test => {
    const files = capture(test);
    const item = test.selected.find(item => item.path === test.faultStRoutine)!;
    const sidecar = item.expectations.sidecar!.path;
    files.delete(sidecar);
    // Leave the original manifest intact: missing captured bytes must remain
    // unknown, rather than becoming a source-declared removal or empty body.
    const revision = await openExplodedPreview(supplier(files));
    assertHealthy(revision, test, new Set([item.path]));
    expect(revision.availability.find(file => file.path === item.path)?.state).toBe('unavailable');
    expect(revision.availability.find(file => file.path === sidecar)?.state).toBe('unavailable');
    expect(revision.readRaw(sidecar)).toBeUndefined();
    expect(revision.ownersOf(item.path).filter(routineResource).length).toBe(0);
    assertOriginals(revision, files);
  }, 30_000);

  it.each(mutationCases)('preserves a controlled present-empty ST sidecar in complete corpus %#', async test => {
    const files = capture(test);
    const item = test.selected.find(item => item.path === test.faultStRoutine)!;
    files.set(item.expectations.sidecar!.path, new Uint8Array());
    controlledManifest(files, 'one captured ST sidecar intentionally empty');
    const revision = await openExplodedPreview(supplier(files));
    assertHealthy(revision, test, new Set([item.path]));
    const resource = selectedRoutine(revision, item);
    expect(resource.data.stContent).toEqual([{ number: 0, text: '' }]);
    const state = revision.availability.find(file => file.path === item.path)?.state;
    expect(state === 'available' || state === 'partial').toBe(true);
    assertOriginals(revision, files);
  }, 30_000);

  it.each(cases.filter(test => test.missingDefinition))('keeps supported caller context after a controlled missing AOI definition in corpus %#', async test => {
    const files = capture(test);
    const missing = test.missingDefinition!;
    files.delete(missing.path);
    controlledManifest(files, 'one AOI definition omitted from an in-memory copy');
    const revision = await openExplodedPreview(supplier(files));
    const excluded = new Set(test.selected.filter(item => item.ownerName === missing.name || item.path === missing.callerPath).map(item => item.path));
    assertHealthy(revision, test, excluded);
    const caller = selectedRoutine(revision, test.selected.find(item => item.path === missing.callerPath)!);
    const invocation = caller.data.fbd?.sheets.flatMap(sheet => sheet.elements).find(element => element.id === missing.invocationId);
    expect(invocation?.kind).toBe('placeholder');
    expect(invocation && 'ports' in invocation ? invocation.ports : undefined).toEqual([]);
    expect(caller.data.fbd?.diagnostics.some(issue => issue.code === 'FBD_UNKNOWN_AOI')).toBe(true);
    expect(revision.availability.find(file => file.path === missing.callerPath)?.state).toBe('partial');
    assertOriginals(revision, files);
  }, 30_000);
});
