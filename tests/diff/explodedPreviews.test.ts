import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import * as api from '../../src';
import * as parserApi from '../../src/parsers';
import * as decoder from '../../src/parsers/l5x/read-xml';
import * as builder from '../../src/parsers/l5x/build-document';
import * as operations from '../../src/parsers/exploded-preview/operation';
import { openedPreviewStates } from '../../src/parsers/exploded-preview/open-exploded-preview';

const root = 'RSLogix5000Content', skeleton = `${root}/${root}.xml`, options = `${root}/export-options.yaml`;
const mainRoutine = `${root}/Programs/MainProgram/Routines/Test_DOW.xml`;
const encode = (text: string) => new TextEncoder().encode(text);
const hash = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
type Files = Record<string, Uint8Array>;
function paired(side: string): Files {
  const directory = new URL(`../fixtures/exploded-preview/day-of-week/${side}.preview/`, import.meta.url);
  const manifest = readFileSync(new URL('manifest.json', directory));
  return { 'manifest.json': new Uint8Array(manifest), ...Object.fromEntries(JSON.parse(manifest.toString()).files
    .map(({ path }: { path: string }) => [path, new Uint8Array(readFileSync(new URL(path, directory)))])) };
}
function pack(files: Files): Files {
  const entries = Object.fromEntries(Object.entries(files).filter(([path]) => path !== 'manifest.json'));
  const manifest = { schemaVersion: 2, source: { path: 'authored.ACD', sha256: 'c'.repeat(64), sizeBytes: 0 },
    generator: { helperVersion: 'test', vendorRevision: '923a9675a53637515c8a5088ff7eed41a9b3eb82', formatVersion: 2, configurationSha256: hash(entries[options]) },
    files: Object.entries(entries).map(([path, bytes]) => ({ path, sizeBytes: bytes.byteLength, sha256: hash(bytes) })) };
  return { ...entries, 'manifest.json': encode(JSON.stringify(manifest)) };
}
function source(files: Files, reverse = false) {
  const entries = Object.entries(files).map(([path, bytes]) => ({ path, sizeBytes: bytes.byteLength }));
  return { entries: reverse ? entries.reverse() : entries, readBytes: vi.fn(async (path: string) => files[path]) };
}
const open = (files: Files, reverse = false) => api.openExplodedPreview(source(files, reverse));
const routine = (instruction: string, name = 'Logic') => `<Routine Name="${name}" Type="RLL"><RLLContent><Rung Number="0" Type="N"><Text>${instruction};</Text></Rung></RLLContent></Routine>`;
const path = (folder: string, name = 'Logic') => `${root}/Programs/${folder}/Routines/${name}.xml`;
const modified = (path: string): api.GitPreviewFileChange => ({ path, status: 'modified' });
const dayFiles = () => [modified(mainRoutine), modified('manifest.json')];
function owned(first: string, second: string, aoi: string): Files {
  return pack({ [options]: paired('current')[options],
    [skeleton]: encode(`<RSLogix5000Content TargetName="C" TargetType="Controller"><Controller Name="C"><AddOnInstructionDefinitions><AddOnInstructionDefinition Name="One"><Routines>${routine(aoi)}</Routines></AddOnInstructionDefinition></AddOnInstructionDefinitions><Programs/></Controller></RSLogix5000Content>`),
    [`${root}/Programs/A/A.xml`]: encode('<Program Name="One"><Routines/></Program>'),
    [`${root}/Programs/B/B.xml`]: encode('<Program Name="Two"><Routines/></Program>'),
    [path('A')]: encode(routine(first)), [path('B')]: encode(routine(second)) });
}
function assertFocus(revision: api.ExplodedPreviewRevision, selected: api.PreviewRoutineSide, model: unknown) {
  const resources = revision.parseResult.data!.resources;
  expect(resources).toContain(selected.routine); expect(resources).toContain(selected.owner);
  expect(selected.routine.data).toBe(model);
  expect(selected.owner.id).toBe(selected.routine.ownerId);
  expect(['program', 'aoi']).toContain(selected.owner.kind);
  expect(selected.owner.data.routines).toContain(selected.routine.data);
}

describe('public comparison of two already-opened preview revisions', () => {
  it('exports the synchronous composer while retaining private helpers', () => {
    expect(api.compareExplodedPreviews).toBeTypeOf('function');
    expect(api).not.toHaveProperty('diffParsedDocuments');
    expect(api.diffPreviewFiles).toBeTypeOf('function');
  });

  it('compares the explicit DayOfWeek pair despite different ACD digests and focuses exact original owners', async () => {
    const previous = await open(paired('previous')), current = await open(paired('current'));
    expect(previous.integrity.manifest!.source.sha256).not.toBe(current.integrity.manifest!.source.sha256);
    const result = api.compareExplodedPreviews(previous, current, dayFiles());
    expect(result).not.toBeInstanceOf(Promise); expect(result.previous).toBe(previous); expect(result.current).toBe(current);
    expect(result.subjects.map(subject => subject.file)).toEqual([modified(mainRoutine)]);
    expect(result.metadataFiles).toEqual([modified('manifest.json')]);
    const subject = result.subjects[0];
    expect(subject.state).toBe('changed');
    expect(subject.coverage).toMatchObject({ typed: 'available', complete: false });
    expect(subject.coverage.limits.map(limit => limit.code)).toEqual(['NORMALIZED_FIELDS_ONLY', 'PARTIAL_PARSE', 'PARTIAL_PARSE']);
    expect(subject.coverage.limits.slice(1).map(limit => limit.revision)).toEqual(['previous', 'current']);
    expect(subject.source).toEqual({ status: 'different', fidelity: 'bytes' });
    expect(subject.routines).toHaveLength(1);
    const focus = subject.routines[0], diff = subject.typed!.programs[0].routineDiffs[0];
    expect(focus.diff).toBe(diff);
    expect(diff).toMatchObject({ name: 'Test_DOW', rungDiffs: [{ kind: 'modified', oldRung: { number: 1 }, newRung: { number: 1 } }] });
    assertFocus(previous, focus.previous!, diff.oldRoutine); assertFocus(current, focus.current!, diff.newRoutine);
    const location = current.resolveSource(focus.current!.routine.sourcePath)[0];
    expect(location.filePath).toBe(mainRoutine);
    expect(new TextDecoder().decode(current.readRaw(location.filePath))).toContain('XIO(Test_CurrentDate)');
    expect(previous.parseResult.data!.source.format).toBe('l5x');
    expect(Object.isFrozen(subject.routines)).toBe(true); expect(Object.isFrozen(focus)).toBe(true);
    expect(Object.isFrozen(focus.current)).toBe(true);
  });

  it('supports self/reverse comparison and shuffled input enumeration without changing model identity', async () => {
    const previous = await open(paired('previous')), current = await open(paired('current'), true);
    const same = api.compareExplodedPreviews(previous, previous, [modified(mainRoutine)]).subjects[0];
    expect(same.state).toBe('unchanged'); expect(same.routines).toEqual([]);
    expect(same.source.status).toBe('identical');
    const reversed = api.compareExplodedPreviews(current, previous, dayFiles()).subjects[0];
    expect(reversed.state).toBe('changed');
    expect(reversed.routines[0].diff.oldRoutine).toBe(current.parseResult.data!.resources.find(resource => resource.kind === 'routine')!.data);
    expect(reversed.routines[0].diff.newRoutine).toBe(previous.parseResult.data!.resources.find(resource => resource.kind === 'routine')!.data);
  });

  it.each(['CRLF', 'BOM', 'manifest'])('keeps %s byte changes independent of supported typed changes', async edit => {
    const files = paired('previous');
    let changed: Files;
    if (edit === 'manifest') {
      const manifest = JSON.parse(new TextDecoder().decode(files['manifest.json'])); manifest.source.path = 'another.ACD'; manifest.generator.helperVersion = 'another-version';
      changed = { ...files, 'manifest.json': encode(JSON.stringify(manifest)) };
    } else {
      const original = files[mainRoutine], content = edit === 'BOM' ? new Uint8Array([0xef, 0xbb, 0xbf, ...original])
        : encode(new TextDecoder().decode(original).replace(/\r?\n/g, '\r\n'));
      expect(content).not.toEqual(original);
      changed = pack({ ...files, [mainRoutine]: content });
    }
    const records = edit === 'manifest' ? [modified('manifest.json')] : dayFiles();
    const result = api.compareExplodedPreviews(await open(files), await open(changed), records);
    expect(result.metadataFiles.map(file => file.path)).toEqual(['manifest.json']);
    expect(result.subjects.map(subject => subject.file.path)).toEqual(edit === 'manifest' ? [] : [mainRoutine]);
    if (edit !== 'manifest') {
      const subject = result.subjects[0];
      expect(subject.state).toBe('source-only');
      expect(subject.routines).toEqual([]);
      expect(subject.source.status).toBe('different'); expect(subject.coverage.typed).toBe('available');
    }
  });

  it('selects same-named program/AOI routines through original model/owner identity in diff traversal order', async () => {
    const previous = await open(owned('XIC(A)', 'XIC(B)', 'XIC(C)'));
    const current = await open(owned('XIO(A)', 'XIO(B)', 'XIO(C)'));
    const result = api.compareExplodedPreviews(previous, current, [modified(path('A')), modified(path('B')), modified(skeleton)]);
    const routines = result.subjects.flatMap(subject => subject.routines);
    expect(routines.map(focus => [focus.diff.name, focus.current!.owner.kind, focus.current!.owner.data.name]))
      .toEqual([['Logic', 'program', 'One'], ['Logic', 'program', 'Two'], ['Logic', 'aoi', 'One']]);
    const diffs = result.subjects.flatMap(subject => [...subject.typed!.programs, ...subject.typed!.aois].flatMap(owner => owner.routineDiffs ?? []));
    for (const [index, focus] of routines.entries()) {
      expect(focus.diff).toBe(diffs[index]);
      assertFocus(previous, focus.previous!, focus.diff.oldRoutine); assertFocus(current, focus.current!, focus.diff.newRoutine);
    }
    expect(current.resolveSource(routines[0].current!.routine.sourcePath)[0].filePath).toBe(path('A'));
    expect(current.resolveSource(routines[1].current!.routine.sourcePath)[0].filePath).toBe(path('B'));
    expect(current.resolveSource(routines[2].current!.routine.sourcePath)[0].filePath).toBe(skeleton);
  });

  it('uses sourcePath for origins when revision-local resource IDs and resource array order differ', async () => {
    const original = await open(paired('current')), previous = await open(paired('previous'));
    const document = original.parseResult.data!, ids = new Map(document.resources.map((resource, index) => [resource.id, `changed-${index}`]));
    const resources = document.resources.map(resource => ({ ...resource, id: ids.get(resource.id)!, ownerId: resource.ownerId && ids.get(resource.ownerId) })).reverse();
    const current = { ...original, parseResult: { ...original.parseResult, data: { ...document, resources } } };
    const focus = api.compareExplodedPreviews(previous, current, [modified(mainRoutine)]).subjects[0].routines[0];
    assertFocus(current, focus.current!, focus.diff.newRoutine);
    expect(focus.current!.routine.id).not.toBe(focus.current!.routine.sourcePath);
    expect(current.resolveSource(focus.current!.routine.sourcePath)[0].filePath).toBe(mainRoutine);
    expect(current.resolveSource(focus.current!.routine.id)).toEqual([]);
  });

  it.each(['rename', 'move'])('keeps original side ownership and explicit uncertainty for a routine %s', async edit => {
    const files = owned('XIC(A)', 'XIC(B)', 'XIC(C)'), changed = { ...files };
    const destination = edit === 'rename' ? path('A', 'Renamed') : path('B', 'Moved');
    delete changed[path('A')];
    changed[destination] = encode(routine('XIC(A)', edit === 'rename' ? 'Renamed' : 'Logic'));
    const previous = await open(files), current = await open(pack(changed));
    const result = api.compareExplodedPreviews(previous, current, [{ path: destination, oldPath: path('A'), status: 'renamed' }]);
    const subject = result.subjects[0];
    expect(subject.previous.path).toBe(path('A')); expect(subject.current.path).toBe(destination);
    expect(previous.readRaw(subject.previous.path)).toEqual(files[path('A')]);
    expect(current.readRaw(subject.current.path)).toEqual(changed[destination]);
    if (edit === 'rename') {
      expect(subject.routines.map(item => item.diff.kind).sort()).toEqual(['added', 'removed']);
      for (const item of subject.routines) {
        if (item.diff.kind === 'added') { expect(item.previous).toBeUndefined(); assertFocus(current, item.current!, item.diff.newRoutine); }
        else { expect(item.current).toBeUndefined(); assertFocus(previous, item.previous!, item.diff.oldRoutine); }
      }
    } else {
      // The destination already owns another Logic routine. A filename move
      // cannot establish which same-name PLC entry is its counterpart.
      expect(subject.coverage.limits.some(limit => limit.code === 'AMBIGUOUS_CORRESPONDENCE')).toBe(true);
      expect(subject.entries.some(entry => entry.state === 'unavailable' && entry.current?.kind === 'routine')).toBe(true);
      expect(current.ownersOf(destination).some(resource => resource.kind === 'routine' && resource.data.name === 'Logic')).toBe(true);
    }
  });

  it('retains a supported header edit and focus while a routine body becomes unavailable', async () => {
    const files = paired('previous'), changed = { ...files, [mainRoutine]: encode('<Routine Name="Test_DOW" Type="RLL"><Description>Changed</Description><ExternalContent><ExternalRoutineXml>opaque</ExternalRoutineXml></ExternalContent></Routine>') };
    const previous = await open(files), current = await open(pack(changed)), result = api.compareExplodedPreviews(previous, current, [modified(mainRoutine)]);
    const subject = result.subjects[0], focus = subject.routines[0];
    expect(focus.diff).toMatchObject({ bodyComparison: 'unavailable', propertyChanges: [expect.objectContaining({ property: 'description' })] });
    expect(focus.diff.rungDiffs).toBeUndefined();
    expect(subject.coverage.limits).toContainEqual(expect.objectContaining({ code: 'UNAVAILABLE_ROUTINE_CONTENT', revision: 'current' }));
    assertFocus(current, focus.current!, focus.diff.newRoutine);
    expect(new TextDecoder().decode(current.readRaw(mainRoutine))).toContain('opaque');
  });

  it.each(['missing member', 'unsupported directory', 'malformed XML'])('keeps %s comparison scope unavailable while retaining partial context and raw browsing', async failure => {
    const files = paired('previous'), changed = { ...files };
    let expectedPath = mainRoutine;
    if (failure === 'missing member') delete changed[mainRoutine];
    else if (failure === 'unsupported directory') { expectedPath = `${root}/Future/unknown.xml`; changed[expectedPath] = encode('<Future/>'); }
    else changed[mainRoutine] = encode('<Routine Name="broken">&unknown;</Routine>');
    const healthy = await open(files), failed = await open(failure === 'missing member' ? changed : pack(changed));
    expect(failed.parseResult.success).toBe(true);
    expect(failed.parseResult.status).toBe('partial');
    expect(failed.availability.find(entry => entry.path === expectedPath)?.state).toBe('unavailable');
    expect(failed.parseResult.data!.resources.find(resource => resource.kind === 'program')?.data.name).toBe('MainProgram');
    expect(failed.ownersOf(skeleton).some(resource => resource.kind === 'controller')).toBe(true);
    if (failure !== 'unsupported directory') expect(failed.parseResult.data!.resources.some(resource => resource.kind === 'routine')).toBe(false);
    for (const [previous, current, side] of [[healthy, failed, 'current'], [failed, healthy, 'previous']] as const) {
      const result = api.compareExplodedPreviews(previous, current, [modified(expectedPath)]);
      const subject = result.subjects[0];
      expect(subject.state).toBe('unavailable');
      expect(subject.typed).toBeUndefined(); expect(subject.routines).toEqual([]);
      expect(subject.coverage).toMatchObject({ typed: 'unavailable', complete: false });
      expect(subject.coverage.limits).toContainEqual(expect.objectContaining({ code: 'UNAVAILABLE_RESOURCE_CONTENT' }));
      expect(result.diagnostics).toContainEqual(expect.objectContaining({ path: expectedPath, revision: side }));
      expect(result.previous).toBe(previous); expect(result.current).toBe(current);
      const healthySide = side === 'current' ? result.previous : result.current;
      const routineResource = healthySide.parseResult.data!.resources.find(resource => resource.kind === 'routine')!;
      expect(healthySide.resolveSource(routineResource.sourcePath)[0].filePath).toBe(mainRoutine);
      expect(healthySide.readRaw(mainRoutine)).toEqual(files[mainRoutine]);
      expect(failed.readRaw(skeleton)).toEqual(files[skeleton]);
    }
  });

  it('does not reopen, parse, hash, finalize or replace evidence after the pair is opened', async () => {
    const oldSource = source(paired('previous')), newSource = source(paired('current'));
    const previous = await api.openExplodedPreview(oldSource), current = await api.openExplodedPreview(newSource);
    const state = openedPreviewStates.get(current)!, file = state.assembly!.files.get(mainRoutine)!;
    const ordered = file.ordered, headers = file.sourceElements;
    const spies = [vi.spyOn(decoder, 'readXml'), vi.spyOn(builder, 'buildDocument'), vi.spyOn(parserApi, 'parseDocumentString'),
      vi.spyOn(globalThis.crypto.subtle, 'digest'), vi.spyOn(operations, 'createPreviewOperation')];
    try {
      const oldReads = oldSource.readBytes.mock.calls.length, newReads = newSource.readBytes.mock.calls.length;
      api.compareExplodedPreviews(previous, current, dayFiles()); api.compareExplodedPreviews(current, previous, dayFiles());
      for (const spy of spies) expect(spy).not.toHaveBeenCalled();
      expect(oldSource.readBytes).toHaveBeenCalledTimes(oldReads); expect(newSource.readBytes).toHaveBeenCalledTimes(newReads);
      expect(file.ordered).toBe(ordered); expect(file.sourceElements).toBe(headers);
      expect(() => state.snapshot.operation.check()).toThrow('finished');
    } finally { for (const spy of spies) spy.mockRestore(); }
  });
});
