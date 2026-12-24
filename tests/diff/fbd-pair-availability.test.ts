import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { compareExplodedPreviews, diffDocuments, openExplodedPreview, parseDocumentString } from '../../src';
import { compareRoutineSources, indexRoutineSources } from '../../src/diff/compareRoutineSources';
import { diffFBD } from '../../src/diff/diffFBD';
import type { PlcResource } from '../../src/types';

// Controlled ambiguity, without claiming provenance from a Studio export.
const definition = '<AddOnInstructionDefinition Name="A"><Parameters><Parameter Name="In" DataType="BOOL" Usage="Input" Visible="true"/></Parameters></AddOnInstructionDefinition>';
const routine = (current: boolean, header = false) => `<Routine Name="R" Type="FBD">${header ? '<Description>Changed header</Description>' : ''}<FBDContent SheetSize="A4" SheetOrientation="Landscape"><Sheet Number="1">${[0, 1].map(index => `<AddOnInstruction Name="A" ID="${index + (current ? 3 : 1)}" Operand="${current ? 'Y' : 'X'}${index}" X="80" Y="40"/>`).join('')}</Sheet></FBDContent></Routine>`;
const controller = (current: boolean, header = false) => `<RSLogix5000Content SchemaRevision="1.0" SoftwareRevision="35.01" TargetType="Controller" TargetName="C"><Controller Name="C">${current ? '' : `<AddOnInstructionDefinitions>${definition}</AddOnInstructionDefinitions>`}<Programs><Program Name="P"><Routines>${routine(current, header)}</Routines></Program></Programs></Controller></RSLogix5000Content>`;
const owner = { kind: 'program' as const, name: 'P' };
function parsed(current: boolean) {
  const result = parseDocumentString(controller(current), 'l5x');
  expect(result.success).toBe(true);
  const document = result.data!, resource = document.resources.find((item): item is Extract<PlcResource, { kind: 'routine' }> => item.kind === 'routine');
  if (!resource) throw new Error('Controlled routine missing');
  return { document, resource, source: document.fragments.find(fragment => fragment.path === `${resource.sourcePath}/FBDContent[1]`)!.value };
}

const root = 'RSLogix5000Content', skeleton = `${root}/${root}.xml`, routinePath = `${root}/Programs/P/Routines/R.xml`;
const encode = (text: string) => new TextEncoder().encode(text);
const hash = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
async function preview(current: boolean) {
  const options = `${root}/export-options.yaml`;
  const files: Record<string, Uint8Array> = Object.fromEntries(Object.entries({
    [options]: 'schema_version: 2\nserialization_format: Xml\nxml_attribute_per_line: false\nomit_export_date: true\nunsafe_skip_dependency_check: false\n',
    [skeleton]: '<RSLogix5000Content SoftwareRevision="35.01" TargetType="Controller" TargetName="C"><Controller Name="C"><Programs/><AddOnInstructionDefinitions/></Controller></RSLogix5000Content>',
    [`${root}/Programs/P/P.xml`]: '<Program Name="P"><Routines/></Program>',
    [routinePath]: routine(current),
    ...(!current ? { [`${root}/AddOnInstructionDefinitions/A/A.xml`]: definition } : {}),
  }).map(([path, text]) => [path, encode(text)]));
  files['manifest.json'] = encode(JSON.stringify({ schemaVersion: 2, fixture: { testGenerated: true },
    source: { path: 'Controlled.ACD', sizeBytes: 0, sha256: hash(new Uint8Array()) },
    generator: { helperVersion: 'controlled', vendorRevision: '923a9675a53637515c8a5088ff7eed41a9b3eb82', formatVersion: 2, configurationSha256: hash(files[options]) },
    files: Object.entries(files).map(([path, bytes]) => ({ path, sizeBytes: bytes.byteLength, sha256: hash(bytes) })),
  }));
  return openExplodedPreview({ entries: Object.entries(files).map(([path, bytes]) => ({ path, sizeBytes: bytes.byteLength })), readBytes: async path => files[path] });
}

describe('cross-revision FBD correspondence availability', () => {
  it('distinguishes two supported self comparisons from the ambiguous direct-source revision pair', () => {
    const previous = parsed(false), current = parsed(true);
    expect(diffFBD(previous.resource.data.fbd, current.resource.data.fbd).complete).toBe(true);
    const direct = diffFBD(previous.resource.data.fbd, current.resource.data.fbd, { previous: previous.source, current: current.source });
    expect(direct.complete).toBe(false);
    expect(direct.sheets[0].elements).toHaveLength(4);
    expect(direct.sheets[0].elements.every(element => element.ambiguous && !(element.oldValue && element.newValue))).toBe(true);
    const [before, after] = [previous, current].map(side => indexRoutineSources(side.document));
    for (const [side, sources] of [[previous, before], [current, after]] as const) expect(compareRoutineSources(sources, sources, side.resource, side.resource, owner).available).toBe(true);
    expect(compareRoutineSources(before, after, previous.resource, current.resource, owner).available).toBe(false);
  });

  it.each([false, true].flatMap(reverse => [false, true].map(header => ({ reverse, header }))))('locates pair uncertainty on both routine paths and preserves supported headers: reverse=$reverse header=$header', ({ reverse, header }) => {
    const previous = controller(false), current = controller(true, header);
    const result = diffDocuments({ state: 'present', source: reverse ? current : previous }, { state: 'present', source: reverse ? previous : current });
    const path = parsed(false).resource.sourcePath;
    expect(result.coverage.limits).toEqual(expect.arrayContaining(['previous', 'current'].map(revision => expect.objectContaining({
      code: 'UNAVAILABLE_ROUTINE_CONTENT', revision, sourcePath: path, message: expect.stringMatching(/source bodies.*unique counterparts/i),
    }))));
    const changes = result.typed?.programs.flatMap(program => program.routineDiffs) ?? [];
    if (header) expect(changes).toMatchObject([{ name: 'R', bodyComparison: 'unavailable', propertyChanges: [{ property: 'description' }] }]);
    else expect(changes).toEqual([]);
    expect(changes.every(change => !change.fbdDiff)).toBe(true);
  });

  it.each([false, true])('uses Raw for the scoped caller when only cross-revision matching is unavailable: reverse=%s', async reverse => {
    const previous = await preview(false), current = await preview(true);
    const comparison = compareExplodedPreviews(reverse ? current : previous, reverse ? previous : current, [{ path: routinePath, status: 'modified' }]);
    const subject = comparison.subjects[0];
    expect(subject.state).toBe('unavailable');
    expect(subject.typed).toBeUndefined();
    expect(subject.routines).toEqual([]);
    expect(subject.source.status).toBe('different');
    expect(previous.readRaw(routinePath)).toEqual(encode(routine(false)));
    expect(current.readRaw(routinePath)).toEqual(encode(routine(true)));
    expect(subject.coverage.limits.filter(limit => limit.code === 'UNAVAILABLE_ROUTINE_CONTENT').map(limit => limit.revision)).toEqual(['previous', 'current']);
  });
});
