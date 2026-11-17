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
    expect(api).not.toHaveProperty('diffParsedDocuments'); expect(api).not.toHaveProperty('diffPreviewFiles');
  });

  it('compares the explicit DayOfWeek pair despite different ACD digests and focuses exact original owners', async () => {
    const previous = await open(paired('previous')), current = await open(paired('current'));
    expect(previous.integrity.manifest!.source.sha256).not.toBe(current.integrity.manifest!.source.sha256);
    const result = api.compareExplodedPreviews(previous, current);
    expect(result).not.toBeInstanceOf(Promise); expect(result.previous).toBe(previous); expect(result.current).toBe(current);
    expect(result.typed?.summary).toMatchObject({ totalChanges: 3, programs: { modified: 1 }, routines: { modified: 1 }, rungs: { modified: 1 } });
    expect(result.projectFiles.map(file => [file.path, file.kind])).toEqual([[mainRoutine, 'modified']]);
    expect(result.metadataFiles.map(file => [file.path, file.kind])).toEqual([['manifest.json', 'modified']]);
    expect(result.coverage).toMatchObject({ typed: 'available', complete: false });
    expect(result.coverage.limits.map(limit => limit.code)).toEqual(['NORMALIZED_FIELDS_ONLY', 'PARTIAL_PARSE', 'PARTIAL_PARSE']);
    expect(result.coverage.limits.slice(1).map(limit => limit.revision)).toEqual(['previous', 'current']);
    expect(result.source).toEqual({ status: 'different', fidelity: 'bytes' });
    expect(result.affectedRoutines).toHaveLength(1);
    const focus = result.affectedRoutines[0], diff = result.typed!.programs[0].routineDiffs[0];
    expect(focus.diff).toBe(diff);
    expect(diff).toMatchObject({ name: 'Test_DOW', rungDiffs: [{ kind: 'modified', oldRung: { number: 1 }, newRung: { number: 1 } }] });
    assertFocus(previous, focus.previous!, diff.oldRoutine); assertFocus(current, focus.current!, diff.newRoutine);
    const location = current.resolveSource(focus.current!.routine.sourcePath)[0];
    expect(location.filePath).toBe(mainRoutine);
    expect(new TextDecoder().decode(current.readRaw(location.filePath))).toContain('XIO(Test_CurrentDate)');
    expect(previous.parseResult.data!.source.format).toBe('l5x');
    expect(Object.isFrozen(result.affectedRoutines)).toBe(true); expect(Object.isFrozen(focus)).toBe(true);
    expect(Object.isFrozen(focus.current)).toBe(true);
  });

  it('supports self/reverse comparison and shuffled input enumeration without changing model identity', async () => {
    const previous = await open(paired('previous')), current = await open(paired('current'), true);
    const same = api.compareExplodedPreviews(previous, previous);
    expect(same.typed?.summary.totalChanges).toBe(0); expect(same.affectedRoutines).toEqual([]);
    expect(same.source.status).toBe('identical'); expect(same.projectFiles).toEqual([]); expect(same.metadataFiles).toEqual([]);
    const reversed = api.compareExplodedPreviews(current, previous);
    expect(reversed.typed?.summary.totalChanges).toBe(3);
    expect(reversed.affectedRoutines[0].diff.oldRoutine).toBe(current.parseResult.data!.resources.find(resource => resource.kind === 'routine')!.data);
    expect(reversed.affectedRoutines[0].diff.newRoutine).toBe(previous.parseResult.data!.resources.find(resource => resource.kind === 'routine')!.data);
  });

  it.each(['CRLF', 'BOM', 'manifest'])('keeps %s byte changes independent of zero typed changes', async edit => {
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
    const result = api.compareExplodedPreviews(await open(files), await open(changed));
    expect(result.typed?.summary.totalChanges).toBe(0); expect(result.affectedRoutines).toEqual([]);
    expect(result.source.status).toBe('different'); expect(result.coverage.typed).toBe('available');
    expect(result.metadataFiles.map(file => file.path)).toEqual(['manifest.json']);
    expect(result.projectFiles.map(file => file.path)).toEqual(edit === 'manifest' ? [] : [mainRoutine]);
  });

  it('selects same-named program/AOI routines through original model/owner identity in diff traversal order', async () => {
    const previous = await open(owned('XIC(A)', 'XIC(B)', 'XIC(C)'));
    const current = await open(owned('XIO(A)', 'XIO(B)', 'XIO(C)'));
    const result = api.compareExplodedPreviews(previous, current);
    expect(result.affectedRoutines.map(focus => [focus.diff.name, focus.current!.owner.kind, focus.current!.owner.data.name]))
      .toEqual([['Logic', 'program', 'One'], ['Logic', 'program', 'Two'], ['Logic', 'aoi', 'One']]);
    const diffs = [...result.typed!.programs, ...result.typed!.aois].flatMap(owner => owner.routineDiffs ?? []);
    for (const [index, focus] of result.affectedRoutines.entries()) {
      expect(focus.diff).toBe(diffs[index]);
      assertFocus(previous, focus.previous!, focus.diff.oldRoutine); assertFocus(current, focus.current!, focus.diff.newRoutine);
    }
    expect(current.resolveSource(result.affectedRoutines[0].current!.routine.sourcePath)[0].filePath).toBe(path('A'));
    expect(current.resolveSource(result.affectedRoutines[1].current!.routine.sourcePath)[0].filePath).toBe(path('B'));
    expect(current.resolveSource(result.affectedRoutines[2].current!.routine.sourcePath)[0].filePath).toBe(skeleton);
  });

  it('uses sourcePath for origins when revision-local resource IDs and resource array order differ', async () => {
    const original = await open(paired('current')), previous = await open(paired('previous'));
    const document = original.parseResult.data!, ids = new Map(document.resources.map((resource, index) => [resource.id, `changed-${index}`]));
    const resources = document.resources.map(resource => ({ ...resource, id: ids.get(resource.id)!, ownerId: resource.ownerId && ids.get(resource.ownerId) })).reverse();
    const current = { ...original, parseResult: { ...original.parseResult, data: { ...document, resources } } };
    const focus = api.compareExplodedPreviews(previous, current).affectedRoutines[0];
    assertFocus(current, focus.current!, focus.diff.newRoutine);
    expect(focus.current!.routine.id).not.toBe(focus.current!.routine.sourcePath);
    expect(current.resolveSource(focus.current!.routine.sourcePath)[0].filePath).toBe(mainRoutine);
    expect(current.resolveSource(focus.current!.routine.id)).toEqual([]);
  });

  it.each(['rename', 'move'])('keeps an unsupported routine %s as addition/removal with its own side selection', async edit => {
    const files = owned('XIC(A)', 'XIC(B)', 'XIC(C)'), changed = { ...files };
    if (edit === 'rename') { delete changed[path('A')]; changed[path('A', 'Renamed')] = encode(routine('XIC(A)', 'Renamed')); }
    else { delete changed[path('A')]; changed[path('B', 'Moved')] = encode(routine('XIC(A)', 'Logic')); }
    const previous = await open(files), current = await open(pack(changed));
    const result = api.compareExplodedPreviews(previous, current), focus = result.affectedRoutines;
    expect(focus.map(item => item.diff.kind).sort()).toEqual(['added', 'removed']);
    for (const item of focus) {
      if (item.diff.kind === 'added') { expect(item.previous).toBeUndefined(); assertFocus(current, item.current!, item.diff.newRoutine); }
      else { expect(item.current).toBeUndefined(); assertFocus(previous, item.previous!, item.diff.oldRoutine); }
    }
  });

  it('retains a supported header edit and focus while a routine body becomes unavailable', async () => {
    const files = paired('previous'), changed = { ...files, [mainRoutine]: encode('<Routine Name="Test_DOW" Type="RLL"><Description>Changed</Description><ExternalContent><ExternalRoutineXml>opaque</ExternalRoutineXml></ExternalContent></Routine>') };
    const previous = await open(files), current = await open(pack(changed)), result = api.compareExplodedPreviews(previous, current);
    const focus = result.affectedRoutines[0];
    expect(focus.diff).toMatchObject({ bodyComparison: 'unavailable', propertyChanges: [expect.objectContaining({ property: 'description' })] });
    expect(focus.diff.rungDiffs).toBeUndefined(); expect(result.typed?.summary.rungs.removed).toBe(0);
    expect(result.coverage.limits).toContainEqual(expect.objectContaining({ code: 'UNAVAILABLE_ROUTINE_CONTENT', revision: 'current' }));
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
      const result = api.compareExplodedPreviews(previous, current);
      expect(result.typed).toBeUndefined(); expect(result.affectedRoutines).toEqual([]);
      expect(result.coverage).toMatchObject({ typed: 'unavailable', complete: false });
      expect(result.coverage.limits).toContainEqual(expect.objectContaining({ code: 'UNAVAILABLE_REVISION', revision: side, message: expect.stringContaining(expectedPath) }));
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
      api.compareExplodedPreviews(previous, current); api.compareExplodedPreviews(current, previous);
      for (const spy of spies) expect(spy).not.toHaveBeenCalled();
      expect(oldSource.readBytes).toHaveBeenCalledTimes(oldReads); expect(newSource.readBytes).toHaveBeenCalledTimes(newReads);
      expect(file.ordered).toBe(ordered); expect(file.sourceElements).toBe(headers);
      expect(() => state.snapshot.operation.check()).toThrow('finished');
    } finally { for (const spy of spies) spy.mockRestore(); }
  });
});
