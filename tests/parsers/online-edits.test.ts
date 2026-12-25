import { describe, expect, it } from 'vitest';
import { diffControllers, parseDocumentString } from '../../src';
import { parseController } from '../parse-controller';
import { loadRoutine, previewFiles, previewRoot } from '../preview-source';

const label = (edit?: string) => edit === undefined ? '' : ` OnlineEditType="${edit}"`;
/** One body of each language. Its text tells which body it is. */
const languages = {
  RLL: (edit?: string, text = edit ?? 'Plain') => `<RLLContent${label(edit)}><Rung Number="0" Type="N"><Text>XIC(${text})OTE(Out);</Text></Rung></RLLContent>`,
  ST: (edit?: string, text = edit ?? 'Plain') => `<STContent${label(edit)}><Line Number="0">${text} := 1;</Line></STContent>`,
  FBD: (edit?: string, text = edit ?? 'Plain') => `<FBDContent SheetSize="A4" SheetOrientation="Landscape"${label(edit)}><Sheet Number="1"><IRef ID="0" X="0" Y="0" Operand="${text}"/></Sheet></FBDContent>`,
};
type Language = keyof typeof languages;
const types = Object.keys(languages) as Language[];
const source = (type: Language, bodies: string, element = 'Program') => `<RSLogix5000Content SoftwareRevision="34.01" TargetType="Controller" TargetName="C"><Controller Name="C"><${element}s><${element} Name="Owner"><Routines><Routine Name="Logic" Type="${type}">${bodies}</Routine></Routines></${element}></${element}s></Controller></RSLogix5000Content>`;
const parse = (type: Language, edits: (string | undefined)[], element?: string) => parseDocumentString(source(type, edits.map(edit => languages[type](edit)).join(''), element));
const routineOf = (result: ReturnType<typeof parse>) => {
  const resource = result.data?.resources.find(item => item.kind === 'routine');
  if (resource?.kind !== 'routine') throw new Error(JSON.stringify(result.errors));
  return resource.data;
};
const shown = (routine: ReturnType<typeof routineOf>) => JSON.stringify([routine.rungs.map(rung => rung.raw), routine.stContent, routine.fbd?.sheets.map(sheet => sheet.elements)]);
const editWarnings = (result: ReturnType<typeof parse>) => result.warnings?.filter(warning => warning.code === 'HIDDEN_L5X_ONLINE_EDITS') ?? [];

describe.each(types)('online edits of %s routines', type => {
  it.each([
    ['the body without an edit type', ['PendingEdits', undefined, 'Original'], 'Plain', 'PendingEdits, Original'],
    ['the original body when every body has an edit type', ['PendingEdits', 'Original', 'TestEdits'], 'Original', 'PendingEdits, TestEdits'],
    ['the first body when none is the original', ['TestEdits', 'PendingEdits'], 'TestEdits', 'PendingEdits'],
  ])('shows %s and names the other bodies in one warning', (_, edits, expected, hidden) => {
    const result = parse(type, edits), routine = routineOf(result);
    expect(shown(routine)).toContain(expected);
    for (const other of hidden.split(', ')) expect(shown(routine)).not.toContain(other);
    expect(routine.editBodies?.map(body => body.onlineEditType)).toEqual(edits);
    expect(result.status).toBe('partial');
    expect(editWarnings(result)).toEqual([{ code: 'HIDDEN_L5X_ONLINE_EDITS',
      message: `Program Owner routine Logic has online edits. These bodies are not shown: ${hidden}.`,
      location: { path: '/RSLogix5000Content/Controller[1]/Programs[1]/Program[1]/Routines[1]/Routine[1]' } }]);
  });

  it('shows the only body without a warning, also when it has an edit type', () => {
    for (const edit of [undefined, 'PendingEdits']) {
      const result = parse(type, [edit]);
      expect(shown(routineOf(result))).toContain(edit ?? 'Plain');
      expect(editWarnings(result)).toEqual([]);
    }
    expect(routineOf(parse(type, [undefined])).editBodies).toBeUndefined();
  });

  it('names a hidden body without an edit type', () => {
    const [warning] = editWarnings(parse(type, [undefined, undefined], 'AddOnInstructionDefinition'));
    expect(warning.message).toBe('AOI Owner routine Logic has online edits. These bodies are not shown: no edit type.');
  });

  it('accounts for the content of every body in the document', () => {
    const document = parse(type, ['Original', 'PendingEdits']).data!, routine = routineOf(parse(type, ['Original', 'PendingEdits']));
    const path = `/RSLogix5000Content/Controller[1]/Programs[1]/Program[1]/Routines[1]/Routine[1]/${type}Content`;
    const mapped = document.mappings.filter(item => item.sourcePath.startsWith(path));
    if (type === 'RLL') {
      const rungs = document.resources.filter(item => item.kind === 'rung');
      expect(rungs.map(item => item.sourcePath)).toEqual([`${path}[1]/Rung[1]`, `${path}[2]/Rung[1]`]);
      expect(rungs.map(item => item.data)).toEqual(routine.editBodies!.map(body => body.rungs[0]));
      expect(mapped.filter(item => item.field === 'raw').map(item => item.resourceId)).toEqual(rungs.map(item => item.id));
    } else if (type === 'ST') {
      expect(mapped.map(item => [item.sourcePath, item.field])).toEqual([0, 1].flatMap(body => [
        [`${path}[${body + 1}]/Line[1]/#text`, `editBodies.${body}.stContent.0.text`], [`${path}[${body + 1}]/Line[1]/@Number`, `editBodies.${body}.stContent.0.number`]]));
    } else expect(document.fragments.filter(item => item.path.startsWith(path)).map(item => item.path)).toEqual([`${path}[1]`, `${path}[2]`]);
  });

  it('compares each body with the body of the same edit type', () => {
    const controller = (pending: string) => parseController(source(type, languages[type]('Original') + languages[type]('PendingEdits', pending))).data!;
    const [program] = diffControllers(controller('Before'), controller('After')).programs;
    expect(program.routineDiffs[0].editComparisons?.map(edit => [edit.onlineEditType, edit.state])).toEqual([['Original', 'unchanged'], ['PendingEdits', 'changed']]);
    expect(diffControllers(controller('Before'), controller('Before')).programs).toEqual([]);
  });
});

describe('online edits of preview routines', () => {
  const directory = `${previewRoot}/Programs/P/Routines`, path = `${directory}/Logic.xml`;
  const open = (type: Language, edits: string[], comparisonSource = false) => {
    const file = `<Routine Name="Logic" Type="${type}">${edits.map(edit => type === 'ST' ? `<STContent${label(edit)}/>` : languages[type](edit)).join('')}</Routine>`;
    const texts = type === 'ST' ? edits.map(edit => [`${directory}/Logic.${edit}.st`, `${edit} := 1;`]) : [];
    return loadRoutine(previewFiles({ [path]: file, ...Object.fromEntries(texts) }), path, { comparisonSource });
  };

  it.each(types)('shows the original %s body and names the other bodies', async type => {
    const result = await open(type, ['PendingEdits', 'Original']);
    expect(shown(result.routine!)).toContain('Original');
    expect(shown(result.routine!)).not.toContain('PendingEdits');
    expect(result.routine!.editBodies).toHaveLength(2);
    expect(result.diagnostics.filter(issue => issue.code === 'HIDDEN_PREVIEW_ONLINE_EDITS')).toEqual([{ code: 'HIDDEN_PREVIEW_ONLINE_EDITS', path,
      message: 'Routine Logic has online edits. These bodies are not shown: PendingEdits.' }]);
  });

  it('gives no such message for a comparison, because it compares every body', async () => {
    const result = await open('RLL', ['PendingEdits', 'Original'], true);
    expect(result.diagnostics.map(issue => issue.code)).not.toContain('HIDDEN_PREVIEW_ONLINE_EDITS');
  });
});
