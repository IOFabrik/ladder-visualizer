import { describe, expect, it } from 'vitest';
import { diffDocuments, parseDocumentString, prepareBoundedPreviewComparison } from '../../src';
import { compareRoutineSources, indexRoutineSources } from '../../src/diff/compareRoutineSources';
import { diffFBD } from '../../src/diff/diffFBD';
import type { PlcResource } from '../../src/types';
import { previewFiles, previewRoot, previewSource } from '../preview-source';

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

const routinePath = `${previewRoot}/Programs/P/Routines/R.xml`;
const preview = (current: boolean) => ({ state: 'present' as const, source: previewSource(previewFiles({
  [routinePath]: routine(current),
  ...(!current ? { [`${previewRoot}/AddOnInstructionDefinitions/A/A.xml`]: definition } : {}),
})) });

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

  it.each([false, true])('leaves the preview routine unavailable when only the pair cannot be matched: reverse=%s', async reverse => {
    const [previous, current] = reverse ? [preview(true), preview(false)] : [preview(false), preview(true)];
    const review = await prepareBoundedPreviewComparison({ identity: 'pair', previous, current, files: [{ path: routinePath, status: 'modified' }] });
    expect(review.subjects).toMatchObject([{ source: 'different' }]);
    const detail = await review.resolve(review.subjects[0].id);
    expect(detail.state).toBe('unavailable');
    expect(detail.entries.every(entry => !entry.routineDiff?.fbdDiff)).toBe(true);
    review.dispose();
  });
});
