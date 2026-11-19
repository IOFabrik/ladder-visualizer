// @vitest-environment jsdom

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement, type ComponentType } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import * as api from '../../src';
import type {
  NormalizedTagData, NormalizedTag,
  PreviewSource, ExplodedPreviewRevision,
} from '../../src';

// Original project bodies and source-derived expectations remain external.
// Every controlled comparison starts from a complete preview with a matching
// original ACD. These copies are not claims about Studio-exported history.
interface FileEvidence { path: string; sha256: string; sizeBytes: number }
interface BaseCase {
  preview: string; manifestSha256: string; sourcePath: string;
  sourceSha256: string; sourceSizeBytes: number;
}
interface DeclarationCase extends BaseCase {
  path: string; name: string; currentFile: FileEvidence;
  withoutDefaults: string[];
  parameter: { name: string; oldUsage: string; currentUsage: string; formats: string[]; oldValue: string; currentValue: string };
  localArray: { name: string; dimensions: number[]; index: number[]; formats: string[]; oldValue: string; currentValue: string };
  localStructure: { name: string; member: string; formats: string[]; oldValue: string; currentValue: string };
}
interface LineEvidence { number: number; sha256: string }
interface STCase extends BaseCase {
  ownerKind: 'program' | 'aoi'; ownerName: string; routine: string;
  path: string; descriptorPath: string; originalFile: FileEvidence; currentFile: FileEvidence;
  changedLine: number; commentLines: number[]; originalLines: LineEvidence[];
  currentLines: LineEvidence[]; trailingNewline: boolean;
}
interface SavedCase extends BaseCase {
  path: string; currentFile: FileEvidence; tag: string; format: string;
  elementName: string; attribute: string; oldValue: string; currentValue: string;
}
interface RLLCase extends BaseCase {
  path: string; currentFile: FileEvidence; program: string; routine: string;
  oldRung: number; currentRung: number; insertedRung: number;
  insertedTextSha256: string; oldContactTextSha256: string; currentContactTextSha256: string;
}
interface Corpus {
  aoi: DeclarationCase; st: STCase[]; delta: SavedCase; temperature: RLLCase;
  description: { old: FileEvidence; current: FileEvidence; oldDescriptionSha256: string; currentDescriptionSha256: string };
}
const external = process.env.LADDER_INSPECTABLE_CORPUS;
const corpus = external ? JSON.parse(readFileSync(external, 'utf8')) as Corpus : undefined;
const hash = (value: Uint8Array | string) => createHash('sha256').update(value).digest('hex');
const encode = (value: string) => new Uint8Array(new TextEncoder().encode(value));
const text = (value: Uint8Array) => new TextDecoder('utf-8', { ignoreBOM: true }).decode(value);

function original(file: FileEvidence): Uint8Array {
  const bytes = new Uint8Array(readFileSync(file.path));
  expect(hash(bytes)).toBe(file.sha256);
  expect(bytes.byteLength).toBe(file.sizeBytes);
  return bytes;
}
function capture(test: BaseCase): Map<string, Uint8Array> {
  const bytes = new Uint8Array(readFileSync(join(test.preview, 'manifest.json')));
  expect(hash(bytes)).toBe(test.manifestSha256);
  const manifest = JSON.parse(text(bytes)) as { files: FileEvidence[] };
  original({ path: test.sourcePath, sha256: test.sourceSha256, sizeBytes: test.sourceSizeBytes });
  return new Map([['manifest.json', bytes], ...manifest.files.map(file =>
    [file.path, original({ ...file, path: join(test.preview, file.path) })] as const)]);
}
function supplier(files: Map<string, Uint8Array>): PreviewSource {
  return { entries: [...files].map(([path, bytes]) => ({ path, sizeBytes: bytes.byteLength })),
    readBytes: async path => files.get(path)! };
}
async function pair(test: BaseCase & { path: string; currentFile: FileEvidence }) {
  const previousBytes = capture(test), currentBytes = new Map(previousBytes);
  currentBytes.set(test.path, original(test.currentFile));
  const manifest = JSON.parse(text(previousBytes.get('manifest.json')!));
  currentBytes.set('manifest.json', encode(JSON.stringify({
    schemaVersion: manifest.schemaVersion,
    fixture: { testGenerated: true, controlledMutation: 'inspectable comparison acceptance', baselineSource: manifest.source },
    source: { path: 'ControlledCopy.ACD', sizeBytes: 0, sha256: hash(new Uint8Array()) },
    generator: { ...manifest.generator, helperVersion: 'controlled-inspectable-corpus' },
    files: [...currentBytes].filter(([path]) => path !== 'manifest.json').map(([path, bytes]) =>
      ({ path, sizeBytes: bytes.byteLength, sha256: hash(bytes) })),
  })));
  const previous = await api.openExplodedPreview(supplier(previousBytes));
  const current = await api.openExplodedPreview(supplier(currentBytes));
  expect(previous.integrity.status).toBe('valid');
  expect(current.integrity.status, current.integrity.diagnostics.map(issue => issue.code + ': ' + issue.message).join('\n')).toBe('valid');
  expect(previous.parseResult.success && current.parseResult.success).toBe(true);
  const subject = api.compareExplodedPreviews(previous, current, [{ path: test.path, status: 'modified' }]).subjects[0];
  expect(subject.state).toBe('changed');
  return { previous, current, subject };
}
function aoi(revision: ExplodedPreviewRevision, name: string) {
  const resource = revision.parseResult.data!.resources.find(resource => resource.kind === 'aoi' && resource.data.name === name);
  if (resource?.kind !== 'aoi') throw new Error('Expected source-backed AOI is unavailable');
  return resource.data;
}
function changedData<T extends { defaultData?: NormalizedTagData[] }>(
  changes: api.PropertyChange[] | undefined, previous: T, current: T, formats: string[],
) {
  const change = changes?.find(change => change.property === 'defaultData');
  expect(change !== undefined).toBe(true);
  expect(change?.oldValue === previous.defaultData).toBe(true);
  expect(change?.newValue === current.defaultData).toBe(true);
  expect(previous.defaultData?.map(value => value.format)).toEqual(formats);
  expect(current.defaultData?.map(value => value.format)).toEqual(formats);
  // A controlled Decorated edit does not overwrite the separately captured L5K.
  expect(hash(previous.defaultData?.find(value => value.format === 'L5K')?.text ?? ''))
    .toBe(hash(current.defaultData?.find(value => value.format === 'L5K')?.text ?? ''));
}
function decorated(data: NormalizedTagData[] | undefined) {
  return data?.find(value => value.format === 'Decorated')?.values;
}
function saved(tag: NormalizedTag | undefined, expected: SavedCase) {
  const value = tag?.data?.find(value => value.format === expected.format)?.values.find(value =>
    value.kind === 'configuration' && value.elementName === expected.elementName);
  return value?.kind === 'configuration' ? value.attributes[expected.attribute] : undefined;
}

describe.skipIf(!external)('opt-in source-backed inspectable comparison corpus', () => {
  it('exposes original AOI declarations and exact scalar, member and array default edits', async () => {
    const expected = corpus!.aoi, result = await pair(expected);
    const change = result.subject.typed?.aois.find(change => change.name === expected.name);
    const previous = aoi(result.previous, expected.name), current = aoi(result.current, expected.name);
    for (const name of expected.withoutDefaults) {
      expect(previous.parameters.find(parameter => parameter.name === name)?.defaultData).toBeUndefined();
      expect(current.parameters.find(parameter => parameter.name === name)?.defaultData).toBeUndefined();
    }
    expect(change?.oldAOI === previous).toBe(true); expect(change?.newAOI === current).toBe(true);
    const details = change;
    expect(Array.isArray(details?.parameterDiffs)).toBe(true);
    expect(Array.isArray(details?.localTagDiffs)).toBe(true);
    expect(details?.parameterDiffs?.map(item => [item.name, item.kind])).toEqual([[expected.parameter.name, 'modified']]);
    expect(details?.localTagDiffs?.map(item => [item.name, item.kind])).toEqual([
      [expected.localStructure.name, 'modified'], [expected.localArray.name, 'modified'],
    ]);
    const parameter = details!.parameterDiffs!.find(item => item.name === expected.parameter.name)!;
    const oldParameter = previous.parameters.find(item => item.name === expected.parameter.name)!;
    const newParameter = current.parameters.find(item => item.name === expected.parameter.name)!;
    expect(parameter.oldParameter === oldParameter).toBe(true); expect(parameter.newParameter === newParameter).toBe(true);
    expect(parameter.propertyChanges?.map(item => item.property).sort()).toEqual(['defaultData', 'defaultValue', 'usage']);
    expect(parameter.propertyChanges?.find(item => item.property === 'usage')).toEqual({
      property: 'usage', oldValue: expected.parameter.oldUsage, newValue: expected.parameter.currentUsage,
    });
    changedData(parameter.propertyChanges, oldParameter, newParameter, expected.parameter.formats);
    const oldScalar = decorated(oldParameter.defaultData)?.find(value => value.kind === 'atomic');
    const newScalar = decorated(newParameter.defaultData)?.find(value => value.kind === 'atomic');
    expect(oldScalar?.kind === 'atomic' ? oldScalar.value : undefined).toBe(expected.parameter.oldValue);
    expect(newScalar?.kind === 'atomic' ? newScalar.value : undefined).toBe(expected.parameter.currentValue);
    for (const declaration of [expected.localArray, expected.localStructure]) {
      const detail = details!.localTagDiffs!.find(item => item.name === declaration.name)!;
      const oldTag = previous.localTags.find(item => item.name === declaration.name)!;
      const newTag = current.localTags.find(item => item.name === declaration.name)!;
      expect(detail.oldTag === oldTag).toBe(true); expect(detail.newTag === newTag).toBe(true);
      expect(detail.propertyChanges?.map(item => item.property)).toEqual(['defaultData']);
      changedData(detail.propertyChanges, oldTag, newTag, declaration.formats);
      expect(oldTag.defaultValue).toBeUndefined(); expect(newTag.defaultValue).toBeUndefined();
      if ('index' in declaration) {
        for (const [tag, expectedValue] of [[oldTag, declaration.oldValue], [newTag, declaration.currentValue]] as const) {
          const array = decorated(tag.defaultData)?.find(value => value.kind === 'array');
          expect(array?.kind === 'array' ? array.dimensions : undefined).toEqual(declaration.dimensions);
          const element = array?.kind === 'array' ? array.elements.find(value => JSON.stringify(value.index) === JSON.stringify(declaration.index)) : undefined;
          expect(element?.index).toEqual(declaration.index); expect(element?.value).toBe(expectedValue);
        }
      } else {
        for (const [tag, expectedValue] of [[oldTag, declaration.oldValue], [newTag, declaration.currentValue]] as const) {
          const structure = decorated(tag.defaultData)?.find(value => value.kind === 'structure');
          const member = structure?.kind === 'structure' ? structure.members.find(value => value.kind === 'atomic' && value.name === declaration.member) : undefined;
          expect(member?.kind === 'atomic' ? member.value : undefined).toBe(expectedValue);
        }
      }
    }
    expect(change).not.toHaveProperty('parameterSummary'); expect(change).not.toHaveProperty('localTagSummary');
    expect(result.subject.typed).not.toHaveProperty('summary');
    expect(result.subject.routines.length).toBe(0);
  });

  it.each(corpus?.st.map((value, index) => ({ value, index })) ?? [])('renders original ST lines and complete comment state for case $index', async ({ value }) => {
    const result = await pair(value);
    expect(hash(result.previous.readRaw(value.path)!)).toBe(value.originalFile.sha256);
    expect(hash(result.current.readRaw(value.path)!)).toBe(value.currentFile.sha256);
    const routine = result.subject.routines.find(item => item.diff.name === value.routine);
    expect(routine?.previous?.owner.kind).toBe(value.ownerKind);
    expect(hash(routine?.previous?.owner.data.name ?? '')).toBe(hash(value.ownerName));
    expect(hash(routine?.current?.owner.data.name ?? '')).toBe(hash(value.ownerName));
    const previous = routine?.previous?.routine.data.stContent, current = routine?.current?.routine.data.stContent;
    const describeLines = (lines: readonly api.STLine[] | undefined) => lines?.map(line => ({ number: line.number, sha256: hash(line.text) }));
    expect(describeLines(previous)).toEqual(value.originalLines);
    expect(describeLines(current)).toEqual(value.currentLines);
    expect(hash(result.previous.readRaw(value.descriptorPath)!)).toBe(hash(result.current.readRaw(value.descriptorPath)!));
    const component = Reflect.get(api, 'StructuredTextComparison') as ComponentType<{
      previous?: readonly api.STLine[]; current?: readonly api.STLine[];
    }> | undefined;
    expect(typeof component).toBe('function');
    const container = document.createElement('div');
    container.innerHTML = renderToStaticMarkup(createElement(component!, { previous, current }));
    const table = container.querySelector('table[aria-label="Structured Text comparison"]');
    expect(table !== null).toBe(true);
    for (const [side, lines] of [['previous', value.originalLines], ['current', value.currentLines]] as const) {
      const codes = Array.from(table!.querySelectorAll<HTMLElement>('code[data-line-number]'))
        .filter(code => code.closest('[data-side]')?.getAttribute('data-side') === side);
      expect(codes.map(code => ({ number: Number(code.dataset.lineNumber), sha256: hash(code.textContent ?? '') }))).toEqual(lines);
      for (const number of value.commentLines) {
        const code = codes.find(code => Number(code.dataset.lineNumber) === number);
        expect(code !== undefined).toBe(true);
        const comment = Array.from(code!.querySelectorAll('.st-comment')).map(span => span.textContent ?? '').join('');
        expect(hash(comment)).toBe(lines.find(line => line.number === number)!.sha256);
      }
    }
    const changedRows = Array.from(table!.querySelectorAll('tbody tr[data-change="modified"]'));
    expect(changedRows.some(row => ['previous', 'current'].every(side =>
      row.querySelector('[data-side="' + side + '"] code[data-line-number="' + value.changedLine + '"]') !== null))).toBe(true);
    const last = value.originalLines[value.originalLines.length - 1];
    expect(last.sha256 === hash('')).toBe(value.trailingNewline);
  });

  it('keeps genuine controller-description edits discoverable without a comparison summary', () => {
    const expected = corpus!.description;
    const result = api.diffDocuments(
      { state: 'present', source: text(original(expected.old)) },
      { state: 'present', source: text(original(expected.current)) },
    );
    const description = result.typed?.controllerInfo.changes.find(change => change.property === 'description');
    expect(hash(String(description?.oldValue))).toBe(expected.oldDescriptionSha256);
    expect(hash(String(description?.newValue))).toBe(expected.currentDescriptionSha256);
    expect(result.typed).not.toHaveProperty('summary');
    expect(result.typed?.programs.length).toBe(0);
  });

  it('retains exact saved private fields and truthful changed state without totals', async () => {
    const expected = corpus!.delta, result = await pair(expected);
    const tag = result.subject.typed?.tags.find(tag => tag.name === expected.tag);
    expect(hash(saved(tag?.oldTag, expected) ?? '')).toBe(hash(expected.oldValue));
    expect(hash(saved(tag?.newTag, expected) ?? '')).toBe(hash(expected.currentValue));
    expect(result.subject.typed).not.toHaveProperty('summary');
    expect(result.subject.routines.length).toBe(0);
  });

  it('preserves real contact and insertion source numbers after rung summaries are removed', async () => {
    const expected = corpus!.temperature, result = await pair(expected);
    const routine = result.subject.routines.find(item => item.diff.name === expected.routine)?.diff;
    const contact = routine?.rungDiffs?.find(rung => rung.oldRung?.number === expected.oldRung && rung.newRung?.number === expected.currentRung);
    expect(hash(contact?.oldRung?.raw ?? '')).toBe(expected.oldContactTextSha256);
    expect(hash(contact?.newRung?.raw ?? '')).toBe(expected.currentContactTextSha256);
    const inserted = routine?.rungDiffs?.find(rung => rung.kind === 'added' && rung.newRung?.number === expected.insertedRung);
    expect(hash(inserted?.newRung?.raw ?? '')).toBe(expected.insertedTextSha256);
    expect(routine).not.toHaveProperty('summary');
    expect(result.subject.typed).not.toHaveProperty('summary');
  });
});
