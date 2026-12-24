import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { diffDocuments, type NormalizedTag } from '../../src';

// LADDER_SCOPED_CORPUS names a JSON file with real L5X revisions and the results that they should give.
interface FileEvidence { path: string; sha256: string; sizeBytes: number }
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
}
const external = process.env.LADDER_SCOPED_CORPUS;
const corpus = external ? JSON.parse(readFileSync(external, 'utf8')) as Corpus : undefined;
const hash = (value: Uint8Array | string) => createHash('sha256').update(value).digest('hex');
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
function configuration(tag: NormalizedTag | undefined, expected: TagExpected): string | undefined {
  const value = tag?.data?.find(data => data.format === expected.format)?.values.find(value =>
    value.kind === 'configuration' && value.elementName === expected.elementName);
  return value?.kind === 'configuration' ? value.attributes[expected.attribute] : undefined;
}

describe.skipIf(!external)('real L5X histories', () => {
  it('characterizes real L5X contact, insertion and FBD correspondence', () => {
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
});
