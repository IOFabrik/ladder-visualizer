import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { openExplodedPreview, type ExplodedPreviewRevision } from '../../src';
import * as xmlDecoder from '../../src/parsers/l5x/read-xml';
import { openedPreviewStates } from '../../src/parsers/exploded-preview/open-exploded-preview';
import evidence from '../fixtures/exploded-preview/source-evidence/source.json';

const root = 'RSLogix5000Content', skeletonPath = `${root}/${root}.xml`;
const routinePath = `${root}/Programs/MainProgram/Routines/Test_DOW.xml`;
const optionsPath = `${root}/export-options.yaml`;
const options = 'schema_version: 2\nserialization_format: Xml\nxml_attribute_per_line: false\nomit_export_date: true\nunsafe_skip_dependency_check: false\n';
const encode = (text: string) => new TextEncoder().encode(text);
const hash = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
const envelope = (body: string) => `<RSLogix5000Content TargetName="Fixture" TargetType="Controller"><Controller Name="Fixture">${body}</Controller></RSLogix5000Content>`;
function synthetic(files: Record<string, string>) {
  const bytes = Object.fromEntries(Object.entries({ [optionsPath]: options, [skeletonPath]: envelope('<Programs/>'), ...files }).map(([path, xml]) => [path, encode(xml)]));
  bytes['manifest.json'] = encode(JSON.stringify({ schemaVersion: 2, source: { path: 'Fixture.ACD', sha256: hash(new Uint8Array()), sizeBytes: 0 },
    generator: { helperVersion: 'test', vendorRevision: '923a9675a53637515c8a5088ff7eed41a9b3eb82', formatVersion: 2, configurationSha256: hash(bytes[optionsPath]) },
    files: Object.entries(bytes).map(([path, data]) => ({ path, sizeBytes: data.byteLength, sha256: hash(data) })) }));
  return bytes;
}
function source(files: Record<string, Uint8Array>, reverse = false) {
  const entries = Object.entries(files).map(([path, bytes]) => ({ path, sizeBytes: bytes.byteLength }));
  return { entries: reverse ? entries.reverse() : entries, readBytes: vi.fn(async (path: string) => files[path]) };
}
function paired(side: string) {
  const fixture = new URL(`../fixtures/exploded-preview/day-of-week/${side}.preview/`, import.meta.url);
  const manifest = readFileSync(new URL('manifest.json', fixture));
  return { 'manifest.json': new Uint8Array(manifest), ...Object.fromEntries(JSON.parse(manifest.toString()).files.map(({ path }: { path: string }) => [path, new Uint8Array(readFileSync(new URL(path, fixture)))])) };
}
const resources = (revision: ExplodedPreviewRevision) => revision.parseResult.data!.resources;
const routine = (body: string) => `<Routine Name="Logic" Type="RLL"><RLLContent><Rung Type="N"><Text><![CDATA[${body}]]></Text></Rung></RLLContent></Routine>`;
const program = (name: string) => `<Program Name="${name}" MainRoutineName="Logic"><Routines/></Program>`;
const ownerFiles = {
  [`${root}/Programs/A/A.xml`]: program('SemanticOne'), [`${root}/Programs/A/Routines/Logic.xml`]: routine('XIC(A);'),
  [`${root}/Programs/B/B.xml`]: program('SemanticTwo'), [`${root}/Programs/B/Routines/Logic.xml`]: routine('XIO(B);'),
};

describe('revision-scoped forward and reverse physical origins', () => {
  it.each(['previous', 'current'])('resolves %s rung, derived Number and contact Text in its own original XML', async side => {
    const bytes = paired(side), revision = await openExplodedPreview(source(bytes));
    expect(revision.parseResult.success).toBe(true);
    const rung = resources(revision).find(resource => resource.kind === 'rung' && resource.data.number === 1)!;
    if (rung.kind !== 'rung') throw new Error('Missing rung');
    const local = '/Routine/RLLContent[1]/Rung[2]';
    expect(revision.resolveSource(rung.id)).toEqual([expect.objectContaining({ filePath: routinePath, sourcePath: local,
      logicalPath: rung.id, resourceId: rung.id, derived: false })]);
    const number = revision.resolveSource({ resourceId: rung.id, field: 'number' });
    expect(number).toEqual([expect.objectContaining({ filePath: routinePath, sourcePath: local, memberPath: '/@Number',
      logicalPath: `${rung.id}/@Number`, field: 'number', resourceId: rung.id, derived: true })]);
    expect(revision.resolveSource(`${rung.id}/@Number`)[0].derived).toBe(true);
    expect(revision.resolveSource({ resourceId: rung.id, field: 'type' })[0].derived).toBe(false);
    const contact = rung.data.instructions[0];
    const locations = revision.resolveSource({ resourceId: rung.id, field: 'raw', textSpan: contact.sourceSpan });
    expect(locations).toEqual([expect.objectContaining({ filePath: routinePath, sourcePath: `${local}/Text[1]`,
      memberPath: '/#cdata', field: 'raw', resourceId: rung.id, derived: false, textSpan: contact.sourceSpan })]);
    expect(rung.data.raw.slice(locations[0].textSpan!.start, locations[0].textSpan!.end)).toBe(`${contact.mnemonic}(Test_CurrentDate)`);
    expect(Object.isFrozen(locations)).toBe(true); expect(Object.isFrozen(locations[0])).toBe(true);
    expect(Object.isFrozen(locations[0].textSpan)).toBe(true);
    expect(locations[0].textSpan).not.toBe(contact.sourceSpan);
    expect(revision.readRaw(routinePath)).toEqual(bytes[routinePath]);
    expect(new TextDecoder().decode(revision.readRaw(routinePath))).not.toContain('Number=');
    expect(revision.parseResult.data!.source.format).toBe('l5x');
    expect(revision.layout.options!.schemaVersion).toBe(2);
  });

  it('keeps same-named Logic routines under distinct semantic program owners and files', async () => {
    const revision = await openExplodedPreview(source(synthetic(ownerFiles)));
    expect(revision.parseResult.success).toBe(true);
    const routines = resources(revision).filter(resource => resource.kind === 'routine');
    expect(routines).toHaveLength(2);
    for (const [index, folder] of ['A', 'B'].entries()) {
      const selected = routines[index], path = `${root}/Programs/${folder}/Routines/Logic.xml`;
      expect(revision.resolveSource(selected.id)[0]).toMatchObject({ filePath: path, sourcePath: '/Routine', resourceId: selected.id });
      const owners = revision.ownersOf(path);
      expect(owners.filter(owner => owner.kind === 'routine')).toEqual([selected]);
      expect(owners.every(owner => owner.id.startsWith(selected.id))).toBe(true);
      expect(resources(revision).find(resource => resource.id === selected.ownerId)!.data.name).toBe(index === 0 ? 'SemanticOne' : 'SemanticTwo');
      expect(revision.ownersOf(path.replaceAll('/', '\\'))).toEqual(owners);
    }
  });

  it('locates a task schedule field on its controller owner without inventing a Task resource', async () => {
    const revision = await openExplodedPreview(source(paired('current')));
    const controller = resources(revision).find(resource => resource.kind === 'controller')!;
    const location = revision.resolveSource({ resourceId: controller.id, field: 'tasks.0.scheduledProgramNames.0' });
    expect(location).toEqual([expect.objectContaining({ filePath: `${root}/Tasks/MainTask.xml`,
      sourcePath: '/Task/ScheduledPrograms[1]/ScheduledProgram[1]', memberPath: '/@Name', resourceId: controller.id,
      field: 'tasks.0.scheduledProgramNames.0', derived: false })]);
    expect(revision.resolveSource(location[0].logicalPath.replace(/\/@Name$/, ''))[0].filePath).toBe(`${root}/Tasks/MainTask.xml`);
    expect(revision.ownersOf(`${root}/Tasks/MainTask.xml`)).toEqual([controller]);
    expect(resources(revision).some(resource => String(resource.kind) === 'task')).toBe(false);
  });

  it('uses recorded normalized field bindings, including document.source fields, without fallback guesses', async () => {
    const path = `${root}/Tasks/Odd.xml`;
    const revision = await openExplodedPreview(source(synthetic({ [skeletonPath]: envelope('<Tasks/><Programs/>'),
      [path]: '<Task Name="Odd" Type="CONTINUOUS" Priority="not-a-number"><ScheduledPrograms/></Task>' })));
    expect(revision.parseResult.success).toBe(true);
    const controller = resources(revision).find(resource => resource.kind === 'controller')!;
    expect(revision.resolveSource({ resourceId: controller.id, field: 'tasks.0.priority' })).toEqual([]);
    expect(revision.resolveSource(`${controller.id}/Tasks[1]/Task[1]/@Priority`)[0]).toMatchObject({ filePath: path, memberPath: '/@Priority' });
    expect(revision.resolveSource({ field: 'targetName' })[0]).toMatchObject({ filePath: skeletonPath,
      sourcePath: '/RSLogix5000Content', memberPath: '/@TargetName', field: 'targetName' });
    expect(revision.resolveSource({ field: 'name' })).toEqual([]);
  });

  it('retains multiple recorded mappings for one normalized field instead of choosing a first match', async () => {
    const path = `${root}/Programs/A/Routines/Logic.xml`;
    const revision = await openExplodedPreview(source(synthetic({ [`${root}/Programs/A/A.xml`]: program('P'),
      [path]: '<Routine Name="Logic" Type="RLL"><RLLContent><Rung Type="N"><Text/><Text/></Rung></RLLContent></Routine>' })));
    expect(revision.parseResult.success).toBe(true);
    const rung = resources(revision).find(resource => resource.kind === 'rung')!;
    expect(revision.resolveSource({ resourceId: rung.id, field: 'raw' }).map(origin => origin.sourcePath)).toEqual([
      '/Routine/RLLContent[1]/Rung[1]/Text[1]', '/Routine/RLLContent[1]/Rung[1]/Text[2]',
    ]);
  });

  it('keeps all forward mappings and reverse resource sets deterministic under reversed enumeration', async () => {
    const files = synthetic(ownerFiles), first = await openExplodedPreview(source(files)), reversed = await openExplodedPreview(source(files, true));
    expect(resources(first).map(resource => resource.id)).toEqual(resources(reversed).map(resource => resource.id));
    for (const header of first.parseResult.data!.sourceElements!) expect(reversed.resolveSource(header.sourcePath)).toEqual(first.resolveSource(header.sourcePath));
    for (const mapping of first.parseResult.data!.mappings) expect(reversed.resolveSource({ resourceId: mapping.resourceId, field: mapping.field }))
      .toEqual(first.resolveSource({ resourceId: mapping.resourceId, field: mapping.field }));
    for (const path of Object.keys(files)) expect(reversed.ownersOf(path).map(resource => resource.id)).toEqual(first.ownersOf(path).map(resource => resource.id));
  });

  it('keeps revision A raw bytes and origins when a sibling shifts revision B occurrence IDs', async () => {
    const path = `${root}/Programs/A/Routines/Logic.xml`;
    const oldFiles = synthetic({ [`${root}/Programs/A/A.xml`]: program('P'), [path]: routine('XIC(Old);') });
    const before = await openExplodedPreview(source(oldFiles));
    const after = await openExplodedPreview(source(synthetic({ [`${root}/Programs/A/A.xml`]: program('P'), [path]: routine('XIO(New);'),
      [`${root}/Programs/A/Routines/A_First.xml`]: '<Routine Name="First" Type="RLL"><RLLContent/></Routine>' })));
    const oldLogic = resources(before).find(resource => resource.kind === 'routine')!;
    const newLogic = resources(after).find(resource => resource.kind === 'routine' && resource.data.name === 'Logic')!;
    expect(oldLogic.id).not.toBe(newLogic.id);
    expect(before.resolveSource(oldLogic.id)[0].filePath).toBe(path);
    expect(after.resolveSource(newLogic.id)[0].filePath).toBe(path);
    expect(before.resolveSource(newLogic.id)).toEqual([]);
    expect(after.resolveSource(oldLogic.id)[0].filePath).toBe(`${root}/Programs/A/Routines/A_First.xml`);
    oldFiles[path].fill(0);
    expect(new TextDecoder().decode(before.readRaw(path))).toContain('XIC(Old);');
    expect(new TextDecoder().decode(after.readRaw(path))).toContain('XIO(New);');
    expect(before.ownersOf(path).filter(resource => resource.kind === 'routine')).toEqual([oldLogic]);
    expect(after.ownersOf(path).filter(resource => resource.kind === 'routine')).toEqual([newLogic]);
  });

  it('retains multiple logical resource owners for one repeated physical module', async () => {
    const revision = await openExplodedPreview(source(synthetic(evidence.files)));
    expect(revision.parseResult.success).toBe(true);
    const path = `${root}/Modules/z.xml`, owners = revision.ownersOf(path);
    expect(owners.map(resource => resource.kind)).toEqual(['module', 'module']);
    expect(new Set(owners.map(resource => resource.id)).size).toBe(2);
    expect(owners.map(resource => revision.resolveSource(resource.id)[0].sourcePath)).toEqual(['/Module', '/Module']);
    expect(owners.map(resource => revision.resolveSource(resource.id)[0].logicalPath)).toEqual(owners.map(resource => resource.id));
  });

  it('does not fabricate origins or owners for unknown paths, fields, spans, metadata or invalid revisions', async () => {
    const revision = await openExplodedPreview(source(paired('current')));
    const rung = resources(revision).find(resource => resource.kind === 'rung')!;
    for (const path of ['/unknown', `${rung.id}/Text[99]`, `${rung.id}/Text[1]/@Missing`, `${rung.id}/Text[1]/Invented`]) expect(revision.resolveSource(path)).toEqual([]);
    for (const field of ['missing', 'raw.missing', 'number.extra']) expect(revision.resolveSource({ resourceId: rung.id, field })).toEqual([]);
    for (const textSpan of [{ start: -1, end: 1 }, { start: 2, end: 1 }, { start: 0, end: 999 }, { start: 0.5, end: 1 }])
      expect(revision.resolveSource({ resourceId: rung.id, field: 'raw', textSpan })).toEqual([]);
    expect(revision.resolveSource({ resourceId: rung.id, field: 'number', textSpan: { start: 0, end: 0 } })).toEqual([]);
    const controller = resources(revision).find(resource => resource.kind === 'controller')!;
    expect(revision.resolveSource({ resourceId: controller.id, field: 'name', textSpan: { start: 0, end: 1 } })).toEqual([]);
    expect(revision.resolveSource({ field: 'targetName', textSpan: { start: 0, end: 1 } })).toEqual([]);
    for (const path of ['manifest.json', optionsPath, '.gitattributes', '../escape', 'unknown.xml']) expect(revision.ownersOf(path)).toEqual([]);
    const unknownPath = `${root}/Unknown/entry.xml`;
    const partial = await openExplodedPreview(source(synthetic({ [unknownPath]: '<Future/>' })));
    expect(partial.parseResult.success).toBe(true);
    expect(partial.parseResult.status).toBe('partial');
    expect(partial.availability.find(entry => entry.path === unknownPath)?.state).toBe('unavailable');
    expect(partial.ownersOf(unknownPath)).toEqual([]);
    expect(partial.resolveSource('/RSLogix5000Content')[0].filePath).toBe(skeletonPath);
    expect(partial.ownersOf(skeletonPath).some(resource => resource.kind === 'controller' && resource.data.name === 'Fixture')).toBe(true);
    expect(partial.readRaw(unknownPath)).toEqual(encode('<Future/>'));
  });

  it('serves cached lookups after disposal without decoding, reading or replacing physical evidence', async () => {
    const input = source(paired('previous')), revision = await openExplodedPreview(input);
    const state = openedPreviewStates.get(revision)!, physical = state.assembly!.files.get(routinePath)!;
    const headers = physical.sourceElements, ordered = physical.ordered, reads = input.readBytes.mock.calls.length;
    const decode = vi.spyOn(xmlDecoder, 'readXml');
    try {
      for (const resource of resources(revision)) revision.resolveSource(resource.id);
      for (const mapping of revision.parseResult.data!.mappings) revision.resolveSource({ resourceId: mapping.resourceId, field: mapping.field });
      for (const entry of revision.entries) revision.ownersOf(entry.path);
      expect(decode).not.toHaveBeenCalled(); expect(input.readBytes).toHaveBeenCalledTimes(reads);
      expect(physical.sourceElements).toBe(headers); expect(physical.ordered).toBe(ordered);
      expect(() => state.snapshot.operation.check()).toThrow('finished');
    } finally { decode.mockRestore(); }
  });
});
