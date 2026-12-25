import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { indexExplodedPreview, loadExplodedPreviewRoutine, parseDocumentString, type PlcDocument } from '../../src';
import cases from '../fixtures/exploded-preview/structured-text/cases.json';
import { loadRoutine, previewRoot as root, previewSource, routineText } from '../preview-source';

const fixture = new URL('../fixtures/exploded-preview/structured-text/', import.meta.url);
const filesOf = (row: (typeof cases)[number]) => ({ ...row.files }) as unknown as Record<string, string>;
const base = () => filesOf(cases.find(row => row.id === 'zero-byte-program')!);
const namespaced = (row: (typeof cases)[number]) => Object.values(filesOf(row)).some(text => text.startsWith('<x:Routine'));
const routine = `${root}/Programs/P/Routines/Logic.xml`;
const sidecar = `${root}/Programs/P/Routines/Logic.st`;
const healthyRoutine = routine.replace('Logic.xml', 'Healthy.xml');
const healthyXml = '<Routine Name="Healthy" Type="RLL"><RLLContent><Rung Type="N"><Text><![CDATA[XIC(Ready)OTE(Output);]]></Text></Rung></RLLContent></Routine>';

/** The routines of one L5X file, with the name of the program or AOI that owns each one. */
function nativeRoutines(document: PlcDocument) {
  return document.resources.flatMap(resource => {
    if (resource.kind !== 'routine') return [];
    const owner = document.resources.find(item => item.id === resource.ownerId);
    return owner?.kind === 'program' || owner?.kind === 'aoi' ? [{ owner: owner.data.name, ...routineText(resource.data) }] : [];
  });
}
const byOwner = (left: { owner: string; name: string }, right: { owner: string; name: string }) =>
  `${left.owner}/${left.name}`.localeCompare(`${right.owner}/${right.name}`);

describe('structured text that is stored beside its routine', () => {
  it.each(cases.filter(row => !namespaced(row)))('matches the native result for $id', async row => {
    const { data: native, warnings } = parseDocumentString(readFileSync(new URL(`oracles/${row.id}.L5X`, fixture), 'utf8'));
    const files = filesOf(row), index = await indexExplodedPreview(previewSource(files));
    const loaded = await Promise.all([...index.programs, ...index.aois].flatMap(owner => owner.routines.map(async entry =>
      ({ owner: owner.name, result: await loadRoutine(files, entry.id) }))));
    expect(loaded.flatMap(({ result }) => result.diagnostics.map(issue => issue.code)).filter(code => code !== 'UNRESOLVED_PREVIEW_REFERENCE'))
      .toEqual((warnings ?? []).filter(warning => warning.code === 'HIDDEN_L5X_ONLINE_EDITS').map(() => 'HIDDEN_PREVIEW_ONLINE_EDITS'));
    expect(loaded.map(({ owner, result }) => ({ owner, ...routineText(result.routine!) })).sort(byOwner)).toEqual(nativeRoutines(native!).sort(byOwner));
  });

  it.each(cases.filter(namespaced))('refuses the routine of $id, whose root is in another XML namespace', async row => {
    const path = `${root}/Programs/P/Routines/Physical.xml`, result = await loadRoutine(filesOf(row), path);
    expect(result.routine).toBeUndefined();
    expect(result.diagnostics).toEqual([expect.objectContaining({ code: 'UNSUPPORTED_PREVIEW_ROUTINE', path })]);
  });

  it.each([
    { label: 'the same edit variant twice', body: '<STContent/><STContent/>', code: 'AMBIGUOUS_PREVIEW_ST_BODY' },
    { label: 'a Line in the XML and in the text file', body: '<STContent><Line Number="0"><![CDATA[old]]></Line></STContent>', code: 'CONFLICTING_PREVIEW_ST_LINES' },
    { label: 'a character that XML does not allow', text: '\u0000', code: 'INVALID_PREVIEW_ST_TEXT' },
    { label: 'an XML noncharacter', text: '\ufffe', code: 'INVALID_PREVIEW_ST_TEXT' },
  ])('refuses $label and keeps the other routines', async ({ body, text, code }) => {
    const files = { ...base(), [healthyRoutine]: healthyXml };
    if (body) files[routine] = files[routine].replace('<STContent Marker="empty"/>', body);
    if (text) files[sidecar] = text;
    const result = await loadRoutine(files, routine);
    expect(result.routine).toBeUndefined();
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code, path: sidecar }));
    expect((await loadRoutine(files, healthyRoutine)).routine!.rungs).toMatchObject([{ number: 0, raw: 'XIC(Ready)OTE(Output);' }]);
  });

  it.each([routine, sidecar])('refuses the routine when %s cannot be read and keeps the other routines', async path => {
    const source = previewSource({ ...base(), [healthyRoutine]: healthyXml });
    const failing = { ...source, readBytes: async (...request: Parameters<typeof source.readBytes>) => {
      if (request[0] === path) throw new Error('Unavailable');
      return source.readBytes(...request);
    } };
    const index = await indexExplodedPreview(source);
    const result = await loadExplodedPreviewRoutine(failing, index, routine);
    expect(result.routine).toBeUndefined();
    expect(result.diagnostics).toEqual([expect.objectContaining({ code: 'UNREADABLE_PREVIEW_ENTRY', path })]);
    expect((await loadExplodedPreviewRoutine(failing, index, healthyRoutine)).routine!.rungs).toHaveLength(1);
  });

  it('keeps characters outside the basic plane', async () => {
    const { routine: loaded } = await loadRoutine({ ...base(), [sidecar]: `Text := '😀';\n` }, routine);
    expect(loaded!.stContent).toMatchObject([{ number: 0, text: `Text := '😀';` }, { number: 1, text: '' }]);
  });

  it('refuses too many line breaks before it splits the text', async () => {
    const payload = '\n'.repeat(200_000);
    const original = String.prototype.split;
    let payloadSplits = 0;
    const spy = vi.spyOn(String.prototype, 'split').mockImplementation(function (this: string, ...args: Parameters<typeof original>) {
      if (String(this) === payload) payloadSplits++;
      return original.apply(this, args);
    });
    try {
      const result = await loadRoutine({ ...base(), [sidecar]: payload }, routine, { resourceLimits: { maxXmlNodes: 100 } });
      expect(result.routine).toBeUndefined();
      expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'XML_NODE_LIMIT_EXCEEDED', path: sidecar }));
      expect(payloadSplits).toBe(0);
    } finally { spy.mockRestore(); }
  });
});

it('joins the CDATA parts of a line in an L5X file without reading them as markup', () => {
  const parsed = parseDocumentString(readFileSync(new URL('oracles/xml-looking-st-text.L5X', fixture), 'utf8'), 'l5x');
  const selected = parsed.data!.resources.find(row => row.kind === 'routine')!;
  expect(selected.data).toMatchObject({ stContent: [{ number: 0, text: `Result := ']]> & <Line Number="99">';` }, { number: 1, text: `Text := '&#55;';` }] });
  expect(parsed.data!.mappings).toContainEqual(expect.objectContaining({ resourceId: selected.id, field: 'stContent.0.text', sourcePath: expect.stringContaining('/#cdata') }));
});
