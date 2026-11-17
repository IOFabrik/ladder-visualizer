import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseDocumentString } from '../../src';
import { buildDocument } from '../../src/parsers/l5x/build-document';
import { readXml } from '../../src/parsers/l5x/read-xml';
import nativeCases from '../fixtures/exploded-preview/routine-restoration/source-cases.json';
import nativeReferences from '../fixtures/exploded-preview/routine-restoration/reference.json';
import { capturePreviewSnapshot } from '../../src/parsers/exploded-preview/inventory';
import { classifyPreviewLayout } from '../../src/parsers/exploded-preview/v2/layout';
import { readController } from '../../src/parsers/exploded-preview/v2/controller';
import { readSourceAttributes } from '../../src/parsers/l5x/l5x-types';
import type { OrderedXmlNode, XmlNode } from '../../src/parsers/l5x/read-xml';

const root = 'RSLogix5000Content';
const directory = `${root}/Programs/P`;
const descriptor = `${directory}/P.xml`;
const routinePath = (stem: string) => `${directory}/Routines/${stem}.xml`;
const encode = (value: string) => new TextEncoder().encode(value);
const options = 'schema_version: 2\nserialization_format: Xml\nxml_attribute_per_line: false\nomit_export_date: true\nunsafe_skip_dependency_check: false\n';
async function open(files: Record<string, string>, ownerXml = '<Program Name="P" MainRoutineName="Logic"><Tags/><Routines/></Program>', unreadable?: string) {
  const payloads = {
    [`${root}/${root}.xml`]: `<RSLogix5000Content TargetType="Controller" TargetName="Fixture" SoftwareRevision="34.01"><Controller Name="Fixture"><Tags/><Programs/>${Object.keys(files).some(path => path.includes('/AddOnInstructionDefinitions/')) ? '<AddOnInstructionDefinitions/>' : ''}</Controller></RSLogix5000Content>`,
    [`${root}/export-options.yaml`]: options, [descriptor]: ownerXml, ...files,
  };
  const snapshot = await capturePreviewSnapshot({ entries: Object.entries(payloads).map(([path, xml]) => ({ path, sizeBytes: encode(xml).byteLength })),
    readBytes: async path => { if (path === unreadable) throw new Error('Unavailable'); return encode(payloads[path]); } });
  const layout = classifyPreviewLayout(snapshot);
  return { snapshot, layout, result: readController(snapshot, layout) };
}
const healthyDirectory = `${root}/Programs/Healthy`;
const healthyRoutine = `${healthyDirectory}/Routines/Good.xml`;
const healthyFiles = {
  [`${healthyDirectory}/Healthy.xml`]: '<Program Name="Healthy"><Routines/></Program>',
  [healthyRoutine]: '<Routine Name="Good" Type="RLL"><RLLContent><Rung Type="N"><Text><![CDATA[XIC(Ready)OTE(Output);]]></Text></Rung></RLLContent></Routine>',
};
function expectHealthySibling(result: ReturnType<typeof readController>) {
  const owner = result.programs.find(owner => owner.directory === healthyDirectory);
  expect(owner).toBeDefined();
  const routine = (owner!.attachment!.grouped.Routines as XmlNode).Routine as XmlNode;
  expect(routine['@_Name']).toBe('Good');
  expect(text(array((routine.RLLContent as XmlNode).Rung)[0].Text)).toBe('XIC(Ready)OTE(Output);');
  expect(result.files.get(healthyRoutine)?.content).toBe(healthyFiles[healthyRoutine]);
}
const array = (value: unknown): XmlNode[] => value === undefined ? [] : Array.isArray(value) ? value : [value as XmlNode];
const element = (nodes: OrderedXmlNode[], name: string) => nodes.find(node => name in node)!;
const children = (node: OrderedXmlNode, name: string) => node[name] as OrderedXmlNode[];
const text = (value: unknown): string => typeof value === 'string' ? value : String((value as XmlNode)['#cdata'] ?? (value as XmlNode)['#text'] ?? '');
const isUnknown = (wrapper: XmlNode) => wrapper['@_Marker'] === 'unknown';
function routines(result: ReturnType<typeof readController>) {
  return array((result.programs[0].attachment!.grouped.Routines as XmlNode).Routine);
}

describe('explicit-owner routine XML and positional RLL restoration', () => {
  it.each([['previous', 'XIC'], ['current', 'XIO']])('restores all four authored DayOfWeek %s rungs with physical derived origins', async (side, contact) => {
    const fixture = new URL(`../fixtures/exploded-preview/day-of-week/${side}.preview/`, import.meta.url);
    const manifest = JSON.parse(readFileSync(new URL('manifest.json', fixture), 'utf8'));
    const snapshot = await capturePreviewSnapshot({ entries: manifest.files, readBytes: async path => readFileSync(new URL(path, fixture)) });
    const result = readController(snapshot, classifyPreviewLayout(snapshot));
    expect(result.available).toBe(true);
    const path = `${root}/Programs/MainProgram/Routines/Test_DOW.xml`;
    const routine = (result.programs[0].attachment!.grouped.Routines as XmlNode).Routine as XmlNode;
    const rungs = array((routine.RLLContent as XmlNode).Rung);
    expect(rungs.map(rung => rung['@_Number'])).toEqual(['0', '1', '2', '3']);
    expect(text(rungs[1].Text)).toBe(`${contact}(Test_CurrentDate)OTE(Result);`);
    expect(text(rungs[1].Comment)).toBe('Check the selected date.');
    const file = result.files.get(path)!;
    const orderedRungs = children(element(children(element(file.ordered, 'Routine'), 'Routine'), 'RLLContent'), 'RLLContent').filter(node => 'Rung' in node);
    for (const [index, rung] of orderedRungs.entries()) {
      const origin = result.origins.get(rung)!;
      expect(origin).toMatchObject({ path, derivedAttributes: ['Number'], sourceElement: { sourcePath: `/Routine/RLLContent[1]/Rung[${index + 1}]` } });
      expect(origin.sourceElement.attributes.Number).toBeUndefined();
      expect(readSourceAttributes(rungs[index]).Number).toBe(String(index));
      expect(Object.keys(rung[':@'] as XmlNode)[0]).toBe('@_Number');
    }
    expect(snapshot.readRaw(path)).toEqual(new Uint8Array(readFileSync(new URL(path, fixture))));
  });

  it('restarts each direct body, overwrites numbers and preserves primitive rungs, nested content and attribute order', async () => {
    const path = routinePath('Logic');
    const original = '\uFEFF<?xml version="1.0"?>\r\n<Routine Name="Logic" Type="RLL" Vendor="keep"><RLLContent OnlineEditType="Original"><Rung Type="N" Number="99" Other="keep"><Comment><![CDATA[Keep comment]]></Comment><Text><![CDATA[NOP();]]></Text></Rung><Vendor><Rung Number="88"/><RLLContent><Rung Number="66"/></RLLContent></Vendor><Rung Other="last" Number="-1" Type="N"/><Rung/><Rung>opaque text</Rung></RLLContent><Metadata><RLLContent><Rung Number="77"/></RLLContent></Metadata><RLLContent OnlineEditType="Pending"><Rung Number="42" Type="N"><Text>NOP();</Text></Rung></RLLContent></Routine>';
    const { result, snapshot } = await open({ [path]: original });
    expect(result.available).toBe(true);
    const routine = routines(result)[0];
    const bodies = array(routine.RLLContent);
    const first = array(bodies[0].Rung), second = array(bodies[1].Rung);
    expect(first.map(rung => rung['@_Number'])).toEqual(['0', '1', '2', '3']);
    expect(second.map(rung => rung['@_Number'])).toEqual(['0']);
    expect(bodies.map(body => body['@_OnlineEditType'])).toEqual(['Original', 'Pending']);
    expect(text(first[0].Comment)).toBe('Keep comment');
    expect(text(first[0].Text)).toBe('NOP();');
    expect(first[3]['#text']).toBe('opaque text');
    expect((bodies[0].Vendor as XmlNode).Rung).toEqual({ '@_Number': '88' });
    expect((((routine.Metadata as XmlNode).RLLContent as XmlNode).Rung as XmlNode)['@_Number']).toBe('77');
    expect(readSourceAttributes(first[0])).toMatchObject({ Number: '0', Type: 'N', Other: 'keep' });
    expect(readSourceAttributes(first[2])).toEqual({ Number: '2' });
    expect(readSourceAttributes(first[3])).toEqual({ Number: '3' });
    const file = result.files.get(path)!;
    expect(file.content).toBe(original);
    const orderedBody = element(children(element(file.ordered, 'Routine'), 'Routine'), 'RLLContent');
    const orderedRungs = children(orderedBody, 'RLLContent').filter(node => 'Rung' in node);
    expect(Object.keys(orderedRungs[0][':@'] as XmlNode)).toEqual(['@_Number', '@_Type', '@_Other']);
    expect(Object.keys(first[0]).filter(name => name.startsWith('@_'))).toEqual(['@_Number', '@_Type', '@_Other']);
    expect(file.sourceElements.find(header => header.sourcePath === '/Routine/RLLContent[1]/Rung[1]')!.attributes).toEqual({ Type: 'N', Number: '99', Other: 'keep' });
    expect(result.origins.get(orderedRungs[2])).toMatchObject({ path, derivedAttributes: ['Number'], sourceElement: { attributes: {}, sourcePath: '/Routine/RLLContent[1]/Rung[3]' } });
    expect(snapshot.readRaw(path)).toEqual(encode(original));
  });

  it('uses the same explicit-owner reader for program and AOI Logic without crossing physical origins', async () => {
    const aoiDirectory = `${root}/AddOnInstructionDefinitions/A`;
    const aoiDescriptor = `${aoiDirectory}/A.xml`, aoiRoutine = `${aoiDirectory}/Routines/Logic.xml`;
    const { result } = await open({
      [routinePath('Logic')]: '<Routine Name="Logic" Type="RLL"><RLLContent><Rung><Text>XIC(ProgramTag);</Text></Rung></RLLContent></Routine>',
      [aoiDescriptor]: '<AddOnInstructionDefinition Name="A"><Routines/></AddOnInstructionDefinition>',
      [aoiRoutine]: '<Routine Name="Logic" Type="RLL"><RLLContent><Rung><Text>XIO(AoiTag);</Text></Rung></RLLContent></Routine>',
    });
    expect(result.available).toBe(true);
    const attachment = result.aois[0].attachment!;
    const programRoutine = routines(result)[0], aoiLogic = (attachment.grouped.Routines as XmlNode).Routine as XmlNode;
    expect(programRoutine).not.toBe(aoiLogic);
    expect(text(array((programRoutine.RLLContent as XmlNode).Rung)[0].Text)).toBe('XIC(ProgramTag);');
    expect(text(array((aoiLogic.RLLContent as XmlNode).Rung)[0].Text)).toBe('XIO(AoiTag);');
    const aoiRung = element(children(element(children(element(result.files.get(aoiRoutine)!.ordered, 'Routine'), 'Routine'), 'RLLContent'), 'RLLContent'), 'Rung');
    expect(result.origins.get(aoiRung)).toMatchObject({ path: aoiRoutine, sourceElement: { sourcePath: '/Routine/RLLContent[1]/Rung[1]' } });
    const programFile = result.files.get(routinePath('Logic'))!;
    const programRung = element(children(element(children(element(programFile.ordered, 'Routine'), 'Routine'), 'RLLContent'), 'RLLContent'), 'Rung');
    expect(result.origins.get(programRung)?.path).toBe(routinePath('Logic'));
  });

  it('keeps omitted and explicitly empty bodies distinct without fabricating rungs', async () => {
    const { result } = await open({
      [routinePath('Absent')]: '<Routine Name="Absent" Type="RLL"/>',
      [routinePath('Empty')]: '<Routine Name="Empty" Type="RLL"><RLLContent/></Routine>',
    });
    expect(result.available).toBe(true);
    const [absent, empty] = routines(result);
    expect(absent.RLLContent).toBeUndefined();
    expect(empty.RLLContent).toBe('');
    expect(array((empty.RLLContent as XmlNode)?.Rung)).toEqual([]);
  });

  it.each(['<Program Name="P"/>', '<Program Name="P"><Routines/><Routines/></Program>', '<Program Name="P"><Routines>meaningful text</Routines></Program>'])
    ('requires a unique valid Routines attachment in the explicit owner', async owner => {
      const path = routinePath('Logic'), xml = '<Routine Name="Logic" Type="RLL"><RLLContent><Rung/></RLLContent></Routine>';
      const { result, snapshot } = await open({ ...healthyFiles, [path]: xml }, owner);
      expect(result.available).toBe(true);
      expectHealthySibling(result);
      expect(result.programs.find(owner => owner.directory === directory)?.descriptor.path).toBe(descriptor);
      expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'MISSING_PREVIEW_ATTACHMENT', path }));
      expect(result.files.has(path)).toBe(false);
      expect(snapshot.readRaw(path)).toEqual(encode(xml));
    });

  it('diagnoses a sidecar without a required v2 routine descriptor', async () => {
    const { result } = await open({ ...healthyFiles, [`${directory}/Routines/Logic.st`]: '' });
    expect(result.available).toBe(true);
    expectHealthySibling(result);
    expect(result.programs.find(owner => owner.directory === directory)?.attachment?.grouped.Routines).toEqual({});
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'MISSING_PREVIEW_ST_ROUTINE', path: `${directory}/Routines/Logic.st` }));
  });

  describe.each(['program', 'aoi'])('native empty-namespace routine parent for %s owners', kind => {
    it.each([
      { label: 'plain parent', namespace: '', wrappers: '<Routines/>', selected: 0 },
      { label: 'local namespace', namespace: '', wrappers: '<Routines xmlns="urn:v"/>', selected: -1 },
      { label: 'inherited namespace', namespace: ' xmlns="urn:v"', wrappers: '<Routines/>', selected: -1 },
      { label: 'empty namespace reset', namespace: ' xmlns="urn:v"', wrappers: '<Routines xmlns=""/>', selected: 0 },
      { label: 'unknown sibling before eligible empty wrapper', namespace: '', wrappers: '<Routines xmlns="urn:v" Marker="unknown"><Opaque/></Routines><Routines/>', selected: 1 },
      { label: 'unknown sibling after eligible empty wrapper', namespace: '', wrappers: '<Routines/><Routines xmlns="urn:v" Marker="unknown"><Opaque/></Routines>', selected: 0 },
      { label: 'inherited unknown sibling before explicit reset', namespace: ' xmlns="urn:v"', wrappers: '<Routines Marker="unknown"><Opaque/></Routines><Routines xmlns=""/>', selected: 1 },
      { label: 'duplicate eligible wrappers plus unknown sibling', namespace: '', wrappers: '<Routines/><Routines xmlns="urn:v" Marker="unknown"><Opaque/></Routines><Routines/>', selected: -1 },
    ])('selects only a unique native parent: $label', async test => {
      const aoi = kind === 'aoi', ownerName = aoi ? 'AddOnInstructionDefinition' : 'Program';
      const ownerDirectory = aoi ? `${root}/AddOnInstructionDefinitions/A` : directory;
      const ownerPath = aoi ? `${ownerDirectory}/A.xml` : descriptor;
      const path = `${ownerDirectory}/Routines/Logic.xml`;
      const ownerXml = `<${ownerName}${test.namespace} Name="Owner">${test.wrappers}</${ownerName}>`;
      const routineXml = '<Routine Name="Logic" Type="RLL"><RLLContent><Rung Number="99" Type="N"><Text>NOP();</Text></Rung></RLLContent></Routine>';
      const { result, snapshot, layout } = await open({ [ownerPath]: ownerXml, [path]: routineXml });
      let files = result.files, origins = result.origins, diagnostics = result.diagnostics;
      let attachment = result.programs[0]?.attachment;
      if (aoi) {
        const { readRoutines } = await import('../../src/parsers/exploded-preview/v2/shared/routines/read-routines');
        const { readXmlFile, findXmlAttachment } = await import('../../src/parsers/exploded-preview/v2/shared/read-xml-collection');
        const state = { files: new Map(), origins: new Map(), diagnostics: [] };
        const file = readXmlFile(snapshot, ownerPath, state, 3)!;
        attachment = findXmlAttachment({ grouped: file.decoded.xml, ordered: file.decoded.ordered }, file.name);
        readRoutines(snapshot, { directory: ownerDirectory, attachment,
          entries: layout.entries.filter(entry => entry.owner?.directory === ownerDirectory) }, state);
        ({ files, origins, diagnostics } = state);
      }
      const wrappers = array(attachment!.grouped.Routines);
      const orderedWrappers = attachment!.ordered.filter(node => 'Routines' in node);
      if (test.selected < 0) {
        expect(files.has(path)).toBe(false);
        expect(diagnostics).toContainEqual(expect.objectContaining({ code: 'MISSING_PREVIEW_ATTACHMENT', path }));
      } else {
        expect(diagnostics).toEqual([]);
        const routine = wrappers[test.selected].Routine as XmlNode;
        expect(array((routine.RLLContent as XmlNode).Rung)[0]['@_Number']).toBe('0');
        expect(files.get(path)!.xml.Routine).toBe(routine);
        const orderedRoutine = element(children(orderedWrappers[test.selected], 'Routines'), 'Routine');
        expect(origins.get(orderedRoutine)?.path).toBe(path);
        expect(wrappers.filter(wrapper => isUnknown(wrapper)).every(wrapper => wrapper.Routine === undefined)).toBe(true);
      }
      for (const [index, wrapper] of wrappers.entries()) if (isUnknown(wrapper)) {
        expect(wrapper.Opaque).toBe('');
        expect(origins.get(orderedWrappers[index])?.path).toBe(ownerPath);
      }
      expect(snapshot.readRaw(path)).toEqual(encode(routineXml));
      expect(snapshot.readRaw(ownerPath)).toEqual(encode(ownerXml));
    });
  });

  it.each([
    { label: 'numeric letters', name: 'L&#111;gic', native: 'Logic', main: 'Logic' },
    { label: 'escaped reference', name: 'L&amp;#111;gic', native: 'L&amp;#111;gic', main: 'L&amp;#111;gic' },
    { label: 'decimal tab', name: 'L&#9;gic', native: 'L&#x9;gic', main: 'L&#x9;gic' },
    { label: 'numeric surrounding spaces', name: '&#32;Logic&#x20;', native: ' Logic ', main: 'Logic' },
    { label: 'literal tab', name: 'L\tgic', native: 'L gic', main: 'L gic' },
  ])('matches the native complete document for $label in detached Routine.Name', async test => {
    const tag = '<Tag Name="Flag" DataType="BOOL"><Data Format="Decorated"><DataValue DataType="BOOL" Value="0"/></Data></Tag>';
    const body = '<RLLContent><Rung Type="N"><Text><![CDATA[NOP();]]></Text></Rung></RLLContent>';
    const original = `<Routine Name="${test.name}" Type="RLL" Vendor="keep">${body}</Routine>`;
    const owner = `<Program Name="P" MainRoutineName="${test.main}"><Tags>${tag}</Tags><Routines/></Program>`;
    const { result, snapshot } = await open({ [routinePath('Logic')]: original, [`${root}/Tags/Flag.xml`]: tag }, owner);
    expect(result.available).toBe(true);
    const actual = buildDocument(result.decoded!);
    const nativeRoutine = `<Routine Name="${test.native}" Type="RLL" Vendor="keep">${body.replace('<Rung ', '<Rung Number="0" ')}</Routine>`;
    const native = `<RSLogix5000Content TargetType="Controller" TargetName="Fixture" SoftwareRevision="34.01"><Controller Name="Fixture"><Tags>${tag}</Tags><Programs>${owner.replace('<Routines/>', `<Routines>${nativeRoutine}</Routines>`)}</Programs></Controller></RSLogix5000Content>`;
    const expected = parseDocumentString(native, 'l5x');
    expect(actual.success).toBe(true);
    expect(expected.success).toBe(true);
    const { sourceElements: physical, ...document } = actual.data!;
    const { sourceElements: nativePhysical, ...nativeDocument } = expected.data!;
    expect(physical).toBeDefined(); expect(nativePhysical).toBeDefined();
    expect(document).toEqual(nativeDocument);
    expect(actual.status).toBe(expected.status);
    expect(actual.warnings).toEqual(expected.warnings);
    const program = actual.data!.resources.find(resource => resource.kind === 'program')!;
    if (program.kind !== 'program') throw new Error('Missing program');
    expect(program.data.mainRoutineName).toBe(program.data.routines[0].name);
    const file = result.files.get(routinePath('Logic'))!, direct = readXml(original).data!;
    expect(file.sourceElements).toEqual(direct.sourceElements);
    const ordered = element(file.ordered, 'Routine');
    expect(ordered[':@']).toEqual(element(direct.ordered, 'Routine')[':@']);
    expect(readSourceAttributes(routines(result)[0])).toEqual(readSourceAttributes(readXml(nativeRoutine).data!.xml.Routine));
    expect(file.content).toBe(original);
    expect(snapshot.readRaw(routinePath('Logic'))).toEqual(encode(original));
  });

  it.each([['unreadable', 'UNREADABLE_PREVIEW_XML'], ['malformed', 'INVALID_XML']])
    ('keeps an %s routine unavailable and reports its physical path', async (mode, code) => {
      const path = routinePath('Bad');
      const original = mode === 'malformed' ? '<Routine><Unfinished></Routine>' : '<Routine Name="Bad" Type="RLL"/>';
      const { result, snapshot } = await open({ ...healthyFiles, [path]: original }, undefined, mode === 'unreadable' ? path : undefined);
      expect(result.available).toBe(true);
      expectHealthySibling(result);
      expect(result.files.has(path)).toBe(false);
      expect(result.programs.find(owner => owner.directory === directory)?.attachment?.grouped.Routines).toEqual({});
      expect(result.diagnostics).toContainEqual(expect.objectContaining({ code, path }));
      if (mode === 'malformed') expect(snapshot.readRaw(path)).toEqual(encode(original));
      else expect(snapshot.readRaw(path)).toBeUndefined();
    });

  it('preserves inline routine Numbers while transforming only newly detached roots', async () => {
    const owner = '<Program Name="P"><Tags/><Routines><Routine Name="Inline" Type="RLL"><RLLContent><Rung Number="42" Type="N"><Text>NOP();</Text></Rung></RLLContent></Routine></Routines></Program>';
    const { result } = await open({ [routinePath('Detached')]: '<Routine Name="Detached" Type="RLL"><RLLContent><Rung Number="75" Type="N"><Text>NOP();</Text></Rung></RLLContent></Routine>' }, owner);
    expect(result.available).toBe(true);
    const [inline, detached] = routines(result);
    expect(array((inline.RLLContent as XmlNode).Rung)[0]['@_Number']).toBe('42');
    expect(array((detached.RLLContent as XmlNode).Rung)[0]['@_Number']).toBe('0');
    const inlineRoot = element(children(element(result.programs[0].descriptor.decoded.ordered, 'Program'), 'Program'), 'Routines');
    const inlineRung = element(children(element(children(element(children(inlineRoot, 'Routines'), 'Routine'), 'Routine'), 'RLLContent'), 'RLLContent'), 'Rung');
    expect(result.origins.get(inlineRung)?.derivedAttributes).toBeUndefined();
  });

  it('transforms wildcard detached roots and restores a zero-byte ST sidecar into its placeholder', async () => {
    const sidecar = `${directory}/Routines/ST.Pending.st`;
    const { result, snapshot } = await open({
      [routinePath('Future')]: '<FutureRoutine Vendor="keep"><RLLContent><Rung Number="100"/><Rung/></RLLContent></FutureRoutine>',
      [routinePath('ST')]: '<Routine Name="ST" Type="ST"><STContent OnlineEditType="Pending"/></Routine>', [sidecar]: '',
    });
    expect(result.available).toBe(true);
    const wrapper = result.programs[0].attachment!.grouped.Routines as XmlNode;
    expect(array(((wrapper.FutureRoutine as XmlNode).RLLContent as XmlNode).Rung).map(rung => rung['@_Number'])).toEqual(['0', '1']);
    expect((wrapper.Routine as XmlNode).STContent).toEqual({ '@_OnlineEditType': 'Pending', Line: { '@_Number': '0', '#cdata': '' } });
    expect(result.files.has(sidecar)).toBe(false);
    expect(result.sidecars.has(sidecar)).toBe(true);
    expect(snapshot.readRaw(sidecar)).toEqual(new Uint8Array());
    expect(result.programs[0].entries.some(entry => entry.path === sidecar)).toBe(true);
  });

  it.each(nativeCases)('matches complete detached subtrees from the actual native $id oracle', async test => {
    const payloads = Object.fromEntries(test.files.map(file => [`${root}/${file.path}`, file.xml]));
    const { result, snapshot } = await open(payloads);
    expect(result.available).toBe(true);
    expect(result.diagnostics).toEqual([]);
    const reference = nativeReferences.find(reference => reference.id === test.id)!;
    for (const native of reference.routines) {
      const actual = result.files.get(native.path)!, expected = readXml(native.xml).data!;
      const name = Object.keys(expected.xml)[0];
      expect(actual.xml[name]).toEqual(expected.xml[name]);
      // Root Name remains physically spelled in ordered evidence. Every child,
      // restored Number and remaining attribute order matches the native tree.
      expect(element(actual.ordered, name)[name]).toEqual(element(expected.ordered, name)[name]);
      const original = payloads[native.path];
      expect(actual.sourceElements).toEqual(readXml(original).data!.sourceElements);
      expect(actual.content).toBe(original);
      expect(snapshot.readRaw(native.path)).toEqual(encode(original));
    }
  });
});
