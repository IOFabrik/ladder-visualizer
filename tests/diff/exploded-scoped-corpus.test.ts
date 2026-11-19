import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { compareExplodedPreviews, diffDocuments, openExplodedPreview,
  type GitPreviewFileChange, type NormalizedTag, type PreviewSource } from '../../src';

// Private source bodies and source-derived expectations are supplied externally.
// Genuine L5X histories characterize L5X only. Scoped cases use verified complete
// native previews and explicitly controlled mutations, never sibling L5X context.
interface FileEvidence { path: string; sha256: string; sizeBytes: number }
interface BaseCase {
  preview: string; manifestSha256: string; sourcePath: string; sourceSha256: string; sourceSizeBytes: number;
}
interface RoutineExpected {
  program: string; routine: string; oldRung: number; currentRung: number; insertedRung: number;
  insertedTextSha256: string; oldContactTextSha256: string; currentContactTextSha256: string;
}
interface TagExpected {
  tag: string; format: string; elementName: string; attribute: string; oldValue: string; currentValue: string;
}
interface Corpus {
  temperatureHistory: RoutineExpected & { A: FileEvidence; B: FileEvidence; C: FileEvidence;
    outputRoutine: string; addedOperand: string; addedInstruction: string;
    inputProgram: string; inputRoutine: string; oldChannel: string; currentChannel: string };
  deltaHistory: TagExpected & { old: FileEvidence; current: FileEvidence };
  abDescriptionHistory: { old: FileEvidence; current: FileEvidence; oldDescriptionSha256: string; currentDescriptionSha256: string };
  st: BaseCase & { path: string; descriptorPath: string; program: string; routine: string; currentFile: FileEvidence;
    oldTextSha256: string; currentTextSha256: string };
  aoi: BaseCase & { definitionPath: string; name: string; parameter: string; oldUsage: string; currentUsage: string;
    oldDirection: string; currentDirection: string; callerPath: string; invocationId: string;
    currentDefinition: FileEvidence; formattedCaller: FileEvidence };
  deltaScoped: BaseCase & TagExpected & { path: string; currentFile: FileEvidence };
  temperatureScoped: BaseCase & RoutineExpected & { path: string; currentFile: FileEvidence };
}
const external = process.env.LADDER_SCOPED_CORPUS;
const corpus = external ? JSON.parse(readFileSync(external, 'utf8')) as Corpus : undefined;
const hash = (value: Uint8Array | string) => createHash('sha256').update(value).digest('hex');
const encode = (value: string) => new TextEncoder().encode(value);
const text = (bytes: Uint8Array) => new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes);

function original(file: FileEvidence): Uint8Array {
  const bytes = new Uint8Array(readFileSync(file.path));
  expect(hash(bytes)).toBe(file.sha256);
  expect(bytes.byteLength).toBe(file.sizeBytes);
  return bytes;
}
function historical(old: FileEvidence, current: FileEvidence) {
  const previousSource = text(original(old)), currentSource = text(original(current));
  const result = diffDocuments({ state: 'present', source: previousSource }, { state: 'present', source: currentSource });
  expect(result.oldRevision.state === 'present' ? hash(result.oldRevision.source) : '').toBe(old.sha256);
  expect(result.newRevision.state === 'present' ? hash(result.newRevision.source) : '').toBe(current.sha256);
  expect(result.typed !== undefined).toBe(true);
  return result;
}
function capture(test: BaseCase): Map<string, Uint8Array> {
  const manifestBytes = new Uint8Array(readFileSync(join(test.preview, 'manifest.json')));
  expect(hash(manifestBytes)).toBe(test.manifestSha256);
  const manifest = JSON.parse(text(manifestBytes)) as { files: FileEvidence[] };
  const source = readFileSync(test.sourcePath);
  expect(hash(source)).toBe(test.sourceSha256);
  expect(source.byteLength).toBe(test.sourceSizeBytes);
  const files = new Map<string, Uint8Array>([['manifest.json', manifestBytes]]);
  for (const entry of manifest.files) files.set(entry.path, original({ ...entry, path: join(test.preview, entry.path) }));
  return files;
}
function supplier(files: Map<string, Uint8Array>): PreviewSource {
  return { entries: [...files].map(([path, bytes]) => ({ path, sizeBytes: bytes.byteLength })),
    readBytes: async path => files.get(path)! };
}
async function controlledPair(test: BaseCase, changes: Array<{ path: string; file: FileEvidence }>) {
  const previousBytes = capture(test), currentBytes = new Map(previousBytes);
  for (const change of changes) currentBytes.set(change.path, original(change.file));
  const baseline = JSON.parse(text(previousBytes.get('manifest.json')!));
  currentBytes.set('manifest.json', encode(JSON.stringify({ schemaVersion: baseline.schemaVersion,
    fixture: { testGenerated: true, controlledMutation: 'source-backed scoped regression', baselineSource: baseline.source },
    source: { path: 'ControlledCopy.ACD', sizeBytes: 0, sha256: hash(new Uint8Array()) },
    generator: { ...baseline.generator, helperVersion: 'controlled-corpus-scope' },
    files: [...currentBytes].filter(([path]) => path !== 'manifest.json').map(([path, bytes]) => ({ path, sizeBytes: bytes.byteLength, sha256: hash(bytes) })),
  })));
  const previous = await openExplodedPreview(supplier(previousBytes));
  const current = await openExplodedPreview(supplier(currentBytes));
  expect(previous.integrity.status).toBe('valid');
  expect(current.integrity.status).toBe('valid');
  expect(previous.parseResult.success && current.parseResult.success).toBe(true);
  return { previous, current, previousBytes, currentBytes };
}
const modified = (path: string): GitPreviewFileChange => ({ path, status: 'modified' });
function configuration(tag: NormalizedTag | undefined, expected: TagExpected): string | undefined {
  const value = tag?.data?.find(data => data.format === expected.format)?.values.find(value =>
    value.kind === 'configuration' && value.elementName === expected.elementName);
  return value?.kind === 'configuration' ? value.attributes[expected.attribute] : undefined;
}

describe.skipIf(!external)('opt-in source-backed scoped comparison corpus', () => {
  it('characterizes real L5X contact, insertion and FBD correspondence without claiming preview context', () => {
    const expected = corpus!.temperatureHistory;
    const contact = historical(expected.A, expected.B).typed?.programs.find(program => program.name === expected.program)
      ?.routineDiffs.find(routine => routine.name === expected.routine)?.rungDiffs.find(rung => rung.oldRung?.number === expected.oldRung);
    expect(hash(contact?.oldRung?.raw ?? '')).toBe(expected.oldContactTextSha256);
    expect(hash(contact?.newRung?.raw ?? '')).toBe(expected.currentContactTextSha256);
    const insertion = historical(expected.B, expected.C);
    const main = insertion.typed?.programs.find(program => program.name === expected.program);
    const routine = main?.routineDiffs.find(item => item.name === expected.routine);
    expect(hash(routine?.rungDiffs?.find(rung => rung.kind === 'added' && rung.newRung?.number === expected.insertedRung)?.newRung?.raw ?? '')).toBe(expected.insertedTextSha256);
    expect(routine?.rungAlignment?.some(pair => pair.oldRung?.number === expected.oldRung && pair.newRung?.number === expected.currentRung)).toBe(true);
    const output = main?.routineDiffs.find(item => item.name === expected.outputRoutine)?.fbdDiff;
    expect(output?.sheets.flatMap(sheet => sheet.elements).some(element => element.kind === 'added'
      && element.newValue?.kind === 'block' && element.newValue.operand === expected.addedOperand && element.newValue.instruction === expected.addedInstruction)).toBe(true);
    expect(output?.sheets.flatMap(sheet => sheet.elements).every(element => element.kind !== 'modified')).toBe(true);
    const channel = insertion.typed?.programs.find(program => program.name === expected.inputProgram)
      ?.routineDiffs.find(item => item.name === expected.inputRoutine)?.fbdDiff?.sheets.flatMap(sheet => sheet.elements)
      .flatMap(element => element.propertyChanges).find(change => change.property === 'operand');
    expect(channel?.oldValue === expected.oldChannel && channel?.newValue === expected.currentChannel).toBe(true);
    const reverse = historical(expected.C, expected.B).typed?.programs.find(program => program.name === expected.program)
      ?.routineDiffs.find(item => item.name === expected.routine);
    expect(hash(reverse?.rungDiffs?.find(rung => rung.kind === 'removed' && rung.oldRung?.number === expected.insertedRung)?.oldRung?.raw ?? '')).toBe(expected.insertedTextSha256);
  });

  it('characterizes real saved coordinate-system fields and AB description-only L5X history', () => {
    const expected = corpus!.deltaHistory;
    const tag = historical(expected.old, expected.current).typed?.tags.find(tag => tag.name === expected.tag);
    expect(configuration(tag?.oldTag, expected)).toBe(expected.oldValue);
    expect(configuration(tag?.newTag, expected)).toBe(expected.currentValue);
    const ab = corpus!.abDescriptionHistory;
    const description = historical(ab.old, ab.current).typed?.controllerInfo.changes.find(change => change.property === 'description');
    expect(hash(String(description?.oldValue))).toBe(ab.oldDescriptionSha256);
    expect(hash(String(description?.newValue))).toBe(ab.currentDescriptionSha256);
  });

  it('resolves an ST-only Git subject through its unchanged real descriptor and exact source lines', async () => {
    const expected = corpus!.st;
    const pair = await controlledPair(expected, [{ path: expected.path, file: expected.currentFile }]);
    const file = modified(expected.path);
    const result = compareExplodedPreviews(pair.previous, pair.current, [file]);
    expect(Array.isArray(result.subjects)).toBe(true);
    expect(result.subjects.map(subject => subject.file.path)).toEqual([expected.path]);
    const subject = result.subjects[0];
    expect(subject.file).toEqual(file);
    expect(subject.state).toBe('changed');
    expect(subject.source).toEqual({ status: 'different', fidelity: 'bytes' });
    const routine = subject.routines.find(item => item.diff.name === expected.routine);
    expect(routine?.previous?.owner.data.name).toBe(expected.program);
    expect(routine?.current?.owner.data.name).toBe(expected.program);
    expect(hash(routine?.diff.stDiff?.oldText ?? '')).toBe(expected.oldTextSha256);
    expect(hash(routine?.diff.stDiff?.newText ?? '')).toBe(expected.currentTextSha256);
    expect(hash(pair.previous.readRaw(expected.descriptorPath)!)).toBe(hash(pair.current.readRaw(expected.descriptorPath)!));
    expect(result.previous).toBe(pair.previous);
    expect(result.current).toBe(pair.current);
    const self = compareExplodedPreviews(pair.previous, pair.previous, [file]).subjects[0];
    expect(self.state).toBe('unchanged');
    expect(self.source.status).toBe('identical');
    const reverse = compareExplodedPreviews(pair.current, pair.previous, [file]).subjects[0];
    expect(hash(reverse.routines[0]?.diff.stDiff?.oldText ?? '')).toBe(expected.currentTextSha256);
    expect(hash(reverse.routines[0]?.diff.stDiff?.newText ?? '')).toBe(expected.oldTextSha256);
  });

  it('keeps AOI-derived caller ports as context for both unchanged and formatting-only real callers', async () => {
    const expected = corpus!.aoi;
    for (const formatCaller of [false, true]) {
      const changes = [{ path: expected.definitionPath, file: expected.currentDefinition },
        ...(formatCaller ? [{ path: expected.callerPath, file: expected.formattedCaller }] : [])];
      const pair = await controlledPair(expected, changes);
      const files = [modified(expected.definitionPath), ...(formatCaller ? [modified(expected.callerPath)] : [])];
      const result = compareExplodedPreviews(pair.previous, pair.current, files);
      expect(Array.isArray(result.subjects)).toBe(true);
      expect(result.subjects.map(subject => subject.file.path)).toEqual(files.map(file => file.path));
      const definition = result.subjects.find(subject => subject.file.path === expected.definitionPath)!;
      expect(definition.state).toBe('changed');
      const aoi = definition.typed?.aois.find(item => item.name === expected.name);
      expect(aoi?.oldAOI?.parameters.find(parameter => parameter.name === expected.parameter)?.usage).toBe(expected.oldUsage);
      expect(aoi?.newAOI?.parameters.find(parameter => parameter.name === expected.parameter)?.usage).toBe(expected.currentUsage);
      expect(definition.routines.some(item => item.current?.routine.data.type === 'FBD' && item.current.owner.kind === 'program')).toBe(false);
      for (const [revision, direction] of [[pair.previous, expected.oldDirection], [pair.current, expected.currentDirection]] as const) {
        const caller = revision.ownersOf(expected.callerPath).find(owner => owner.kind === 'routine');
        const invocation = caller?.kind === 'routine' ? caller.data.fbd?.sheets.flatMap(sheet => sheet.elements).find(element => element.id === expected.invocationId) : undefined;
        expect(invocation && 'ports' in invocation ? invocation.ports.find(port => port.id === expected.parameter)?.direction : undefined).toBe(direction);
      }
      if (formatCaller) {
        const caller = result.subjects.find(subject => subject.file.path === expected.callerPath)!;
        expect(caller.state).toBe('source-only');
        expect(caller.source.status).toBe('different');
        expect(caller.routines).toEqual([]);
      }
    }
  });

  it('scopes a controlled real saved-motion-tag field edit without detached parsing', async () => {
    const expected = corpus!.deltaScoped;
    const pair = await controlledPair(expected, [{ path: expected.path, file: expected.currentFile }]);
    const result = compareExplodedPreviews(pair.previous, pair.current, [modified(expected.path)]);
    expect(Array.isArray(result.subjects)).toBe(true);
    expect(result.subjects.map(subject => subject.file.path)).toEqual([expected.path]);
    const subject = result.subjects[0];
    expect(subject.state).toBe('changed');
    const tag = subject.typed?.tags.find(item => item.name === expected.tag);
    expect(configuration(tag?.oldTag, expected)).toBe(expected.oldValue);
    expect(configuration(tag?.newTag, expected)).toBe(expected.currentValue);
    expect(subject.routines).toEqual([]);
    expect(hash(pair.current.readRaw(expected.path)!)).toBe(expected.currentFile.sha256);
  });

  it('retains inspected contact and insertion correspondence in a controlled complete native project', async () => {
    const expected = corpus!.temperatureScoped;
    const pair = await controlledPair(expected, [{ path: expected.path, file: expected.currentFile }]);
    const result = compareExplodedPreviews(pair.previous, pair.current, [modified(expected.path)]);
    expect(Array.isArray(result.subjects)).toBe(true);
    expect(result.subjects.map(subject => subject.file.path)).toEqual([expected.path]);
    const subject = result.subjects[0];
    expect(subject.state).toBe('changed');
    const routine = subject.routines.find(item => item.diff.name === expected.routine);
    expect(routine?.previous?.owner.data.name).toBe(expected.program);
    expect(routine?.current?.owner.data.name).toBe(expected.program);
    const contact = routine?.diff.rungDiffs?.find(rung => rung.oldRung?.number === expected.oldRung && rung.newRung?.number === expected.currentRung);
    expect(hash(contact?.oldRung?.raw ?? '')).toBe(expected.oldContactTextSha256);
    expect(hash(contact?.newRung?.raw ?? '')).toBe(expected.currentContactTextSha256);
    const inserted = routine?.diff.rungDiffs?.find(rung => rung.kind === 'added' && rung.newRung?.number === expected.insertedRung);
    expect(hash(inserted?.newRung?.raw ?? '')).toBe(expected.insertedTextSha256);
  });
});
