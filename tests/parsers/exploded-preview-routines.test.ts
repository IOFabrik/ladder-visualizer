import { describe, expect, it } from 'vitest';
import { parseDocumentString, type NormalizedRoutine } from '../../src';
import nativeCases from '../fixtures/exploded-preview/routine-restoration/source-cases.json';
import nativeReferences from '../fixtures/exploded-preview/routine-restoration/reference.json';
import { loadRoutine, previewFiles, previewRoot as root, routineText } from '../preview-source';

const path = `${root}/Programs/P/Routines/Logic.xml`;
const load = (xml: string) => loadRoutine(previewFiles({ [path]: xml }), path);
const numbers = (routine?: NormalizedRoutine) => routine?.rungs.map(rung => rung.number);

/** The same routine in the L5X file that Studio's own tool rebuilt. */
function native(xml: string): NormalizedRoutine {
  const result = parseDocumentString(`<RSLogix5000Content TargetType="Controller" TargetName="C"><Controller Name="C"><Programs><Program Name="P"><Routines>${xml}</Routines></Program></Programs></Controller></RSLogix5000Content>`);
  const routine = result.data!.resources.find(resource => resource.kind === 'routine');
  if (routine?.kind !== 'routine') throw new Error('Missing native routine');
  return routine.data;
}

describe('ladder routine files without rung numbers', () => {
  it('numbers the rungs of each body from zero and ignores nested rungs', async () => {
    const { routine, diagnostics } = await load('\uFEFF<?xml version="1.0"?>\r\n<Routine Name="Logic" Type="RLL"><RLLContent OnlineEditType="Original">'
      + '<Rung Type="N" Number="99"><Comment><![CDATA[Keep comment]]></Comment><Text><![CDATA[NOP();]]></Text></Rung>'
      + '<Vendor><Rung Number="88"/><RLLContent><Rung Number="66"/></RLLContent></Vendor><Rung Number="42"><Text>XIC(A);</Text></Rung></RLLContent>'
      + '<RLLContent OnlineEditType="Pending"><Rung Number="5"><Text>XIO(A);</Text></Rung></RLLContent></Routine>');
    expect(diagnostics.map(issue => issue.code)).toEqual(['HIDDEN_PREVIEW_ONLINE_EDITS', 'UNRESOLVED_PREVIEW_REFERENCE']);
    expect(routineText(routine!).rungs).toEqual([{ number: 0, raw: 'NOP();', comment: 'Keep comment' }, { number: 1, raw: 'XIC(A);', comment: undefined }]);
    expect(routine!.editBodies?.map(body => body.rungs.map(({ number, raw }) => [number, raw]))).toEqual([[[0, 'NOP();'], [1, 'XIC(A);']], [[0, 'XIO(A);']]]);
  });

  it('distinguishes an omitted body from an empty body', async () => {
    const omitted = await load('<Routine Name="Logic" Type="RLL"/>');
    expect(omitted.routine).toBeUndefined();
    expect(omitted.diagnostics).toContainEqual(expect.objectContaining({ code: 'UNRENDERABLE_PREVIEW_ROUTINE', path }));
    const empty = await load('<Routine Name="Logic" Type="RLL"><RLLContent/></Routine>');
    expect(empty).toMatchObject({ routine: { rungs: [] }, diagnostics: [] });
  });

  it('numbers only rungs outside another XML namespace', async () => {
    const { routine } = await load('<Routine Name="Logic" Type="RLL"><RLLContent><Rung xmlns="urn:vendor" Number="74"/><Rung Number="75"/><Rung xmlns="urn:other" Number="76"/><Rung Number="77"/></RLLContent></Routine>');
    expect(numbers(routine)).toEqual([74, 0, 76, 1]);
  });

  it('reads character references in names, types and instructions', async () => {
    const { routine } = await load('<Routine Name="&#76;ogic" Type="&#82;LL"><RLLContent><Rung Type="&#78;"><Text>X&#73;C(Start)OTE(Motor);</Text></Rung></RLLContent></Routine>');
    expect(routineText(routine!)).toMatchObject({ name: 'Logic', type: 'RLL', rungs: [{ number: 0, raw: 'XIC(Start)OTE(Motor);' }] });
  });

  it('reads single-quoted attributes after a comment and an instruction before the root', async () => {
    const { routine } = await load("<!-- exported --><?vendor note?>\n<Routine Name='Logic' Type='RLL'><RLLContent><Rung Type='N'><Text>NOP();</Text></Rung></RLLContent></Routine>");
    expect(routineText(routine!)).toMatchObject({ name: 'Logic', type: 'RLL', rungs: [{ number: 0, raw: 'NOP();' }] });
  });

  // The cases without a ladder body are tested above.
  const ladderCases = nativeCases.flatMap(test => nativeReferences.find(reference => reference.id === test.id)!.routines
    .filter(routine => /^<Routine\b[^>]*Type="RLL"/.test(routine.xml) && routine.xml.includes('<RLLContent'))
    .map(routine => ({ id: test.id, routine, namespaced: /^<Routine xmlns=/.test(routine.xml),
      files: previewFiles(Object.fromEntries(test.files.map(file => [`${root}/${file.path}`, file.xml]))) })));

  it.each(ladderCases.filter(test => !test.namespaced))('matches the native result of $id for $routine.path', async ({ files, routine }) => {
    const loaded = await loadRoutine(files, routine.path);
    expect(routineText(loaded.routine!)).toEqual(routineText(native(routine.xml)));
  });

  it.each(ladderCases.filter(test => test.namespaced))('refuses the routine of $id, whose root is in another XML namespace', async ({ files, routine }) => {
    const loaded = await loadRoutine(files, routine.path);
    expect(loaded.routine).toBeUndefined();
    expect(loaded.diagnostics).toContainEqual(expect.objectContaining({ code: 'UNSUPPORTED_PREVIEW_ROUTINE', path: routine.path }));
  });
});
