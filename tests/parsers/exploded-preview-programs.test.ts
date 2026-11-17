import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseDocumentString } from '../../src';
import nativeSource from '../fixtures/exploded-preview/program-owners/source-files.json';
import { buildDocument } from '../../src/parsers/l5x/build-document';
import { readXml } from '../../src/parsers/l5x/read-xml';
import { capturePreviewSnapshot } from '../../src/parsers/exploded-preview/inventory';
import { classifyPreviewLayout } from '../../src/parsers/exploded-preview/v2/layout';
import { readController } from '../../src/parsers/exploded-preview/v2/controller';
import { createPreviewOperation } from '../../src/parsers/exploded-preview/operation';
import type { OrderedXmlNode, XmlNode } from '../../src/parsers/l5x/read-xml';

const root = 'RSLogix5000Content';
const directory = (name: string) => `${root}/Programs/${name}`;
const descriptor = (name: string, stem = name) => `${directory(name)}/${stem}.xml`;
const tagPath = (name: string, tag = 'Shared') => `${directory(name)}/Tags/${tag}.xml`;
const tag = (name: string, value: number) => `<Tag Name="${name}" DataType="DINT"><Data Format="Decorated"><DataValue DataType="DINT" Value="${value}"/></Data></Tag>`;
const encode = (text: string) => new TextEncoder().encode(text);
const skeletonPath = `${root}/${root}.xml`;
const skeleton = (programs = '<Programs/>') => `<RSLogix5000Content TargetType="Controller" TargetName="Fixture" SoftwareRevision="34.01"><Controller Name="Fixture"><Tags/>${programs}</Controller></RSLogix5000Content>`;
const optionsPath = `${root}/export-options.yaml`;
const options = 'schema_version: 2\nserialization_format: Xml\nxml_attribute_per_line: false\nomit_export_date: true\nunsafe_skip_dependency_check: false\n';
async function open(files: Record<string, string>, reverse = false, controller = skeleton()) {
  const payloads = { [skeletonPath]: controller, [optionsPath]: options, ...files };
  const entries = Object.entries(payloads).map(([path, text]) => ({ path, sizeBytes: encode(text).byteLength }));
  const supplied: string[] = [];
  const snapshot = await capturePreviewSnapshot({ entries: reverse ? entries.reverse() : entries,
    readBytes: async path => { supplied.push(path); return encode(payloads[path]); } });
  return { snapshot, supplied, result: readController(snapshot, classifyPreviewLayout(snapshot)) };
}
const array = (value: unknown): XmlNode[] => value === undefined ? [] : Array.isArray(value) ? value : [value as XmlNode];
const element = (nodes: OrderedXmlNode[], name: string) => nodes.find(node => name in node)!;
const children = (node: OrderedXmlNode, name: string) => node[name] as OrderedXmlNode[];
const value = (tagNode: XmlNode) => ((tagNode.Data as XmlNode).DataValue as XmlNode)['@_Value'];

const healthyPath = `${root}/Tags/Healthy.xml`;
const openWithHealthySibling: typeof open = (files, ...args) => open({ [healthyPath]: tag('Healthy', 99), ...files }, ...args);
function expectHealthyController(result: ReturnType<typeof readController>) {
  expect(result.available).toBe(true);
  const healthy = (result.controller!.grouped.Tags as XmlNode).Tag as XmlNode;
  expect(healthy).toMatchObject({ '@_Name': 'Healthy' });
  expect(value(healthy)).toBe('99');
  const node = element(children(element(result.controller!.ordered, 'Tags'), 'Tags'), 'Tag');
  expect(result.origins.get(node)).toMatchObject({ path: healthyPath, sourceElement: { sourcePath: '/Tag' } });
}

describe('program descriptors and explicitly owned tag collections', () => {
  it('keeps same-named controller and two program tags in their own scopes and physical origins', async () => {
    const { result, snapshot } = await open({
      [`${root}/Tags/Shared.xml`]: tag('Shared', 1),
      [descriptor('A')]: '<Program Name="First"><Tags/><Routines/></Program>',
      [tagPath('A')]: tag('Shared', 2),
      [descriptor('B')]: '<Program Name="Second"><Tags/><Routines/></Program>',
      [tagPath('B')]: tag('Shared', 3),
    });
    expect(result.available).toBe(true);
    expect(result.programs).toHaveLength(2);
    const controllerTag = (result.controller!.grouped.Tags as XmlNode).Tag as XmlNode;
    expect(value(controllerTag)).toBe('1');
    for (const [index, name] of ['A', 'B'].entries()) {
      const owner = result.programs[index];
      expect(owner.directory).toBe(directory(name));
      expect(owner.descriptor.path).toBe(descriptor(name));
      const ownedTag = (owner.attachment!.grouped.Tags as XmlNode).Tag as XmlNode;
      expect(value(ownedTag)).toBe(String(index + 2));
      expect(ownedTag).toBe(result.files.get(tagPath(name))!.xml.Tag);
      const orderedTag = element(children(element(owner.attachment!.ordered, 'Tags'), 'Tags'), 'Tag');
      expect(result.origins.get(orderedTag)).toMatchObject({ path: tagPath(name), sourceElement: { sourcePath: '/Tag' } });
      expect(snapshot.readRaw(tagPath(name))).toEqual(encode(tag('Shared', index + 2)));
    }
    expect(controllerTag).not.toBe((result.programs[0].attachment!.grouped.Tags as XmlNode).Tag);
  });

  it('selects the physical descriptor case-insensitively while semantic metadata and inline child order stay XML-derived', async () => {
    const path = descriptor('Physical', 'pHYSICAL');
    const original = '<Program Name="SemanticName" MainRoutineName="ChosenLogic" Class="Standard"><Description>Authored</Description><Tags><Tag Name="Inline"/></Tags><Parameters><Parameter Name="Z"/><Parameter Name="A"/></Parameters><Routines/></Program>';
    const { result } = await open({ [path]: original, [tagPath('Physical', 'Z')]: tag('Z', 9), [tagPath('Physical', 'A')]: tag('A', 1) });
    expect(result.available).toBe(true);
    const owner = result.programs[0];
    expect(owner.descriptor.path).toBe(path);
    expect(owner.attachment!.grouped).toMatchObject({ '@_Name': 'SemanticName', '@_MainRoutineName': 'ChosenLogic', '@_Class': 'Standard',
      Description: 'Authored', Parameters: { Parameter: [{ '@_Name': 'Z' }, { '@_Name': 'A' }] } });
    expect(array((owner.attachment!.grouped.Tags as XmlNode).Tag).map(node => node['@_Name'])).toEqual(['Inline', 'A', 'Z']);
    const attached = (result.controller!.grouped.Programs as XmlNode).Program;
    expect(attached).toBe(result.files.get(path)!.xml.Program);
    const orderedTags = children(element(owner.attachment!.ordered, 'Tags'), 'Tags');
    expect(orderedTags.map(node => result.origins.get(node)?.path)).toEqual([path, tagPath('Physical', 'A'), tagPath('Physical', 'Z')]);
  });

  it('orders owner directories and scoped tags deterministically while retaining inline Programs first', async () => {
    const files = {
      [descriptor('z')]: '<Program Name="Z"><Tags/></Program>', [tagPath('z', 'b')]: tag('b', 2), [tagPath('z', 'A')]: tag('A', 1),
      [descriptor('a.b')]: '<Program Name="Dotted"><Tags/></Program>', [descriptor('a')]: '<Program Name="A"><Tags/></Program>',
    };
    const controller = skeleton('<Programs><Program Name="Inline"/></Programs>');
    const first = await open(files, false, controller), reversed = await open(files, true, controller);
    expect(first.result.available).toBe(true);
    expect(first.result.programs.map(owner => owner.directory)).toEqual(['a', 'a.b', 'z'].map(directory));
    expect(array((first.result.controller!.grouped.Programs as XmlNode).Program).map(node => node['@_Name'])).toEqual(['Inline', 'A', 'Dotted', 'Z']);
    expect(first.result.decoded!.ordered).toEqual(reversed.result.decoded!.ordered);
  });

  it('preserves intentionally empty versus omitted Tags while consuming owned routine XML and ST separately', async () => {
    const routine = `${directory('Empty')}/Routines/Logic.xml`, sidecar = `${directory('Empty')}/Routines/Logic.Pending.st`;
    const { result } = await open({
      [descriptor('Empty')]: '<Program Name="Empty"><Tags/><Routines/></Program>',
      [descriptor('Omitted')]: '<Program Name="Omitted"/>',
      [routine]: '<Routine Name="Logic" Type="ST"><STContent OnlineEditType="Pending"/></Routine>', [sidecar]: '',
    });
    expect(result.available).toBe(true);
    expect(result.programs).toHaveLength(2);
    expect(array((result.programs[0].attachment!.grouped.Tags as XmlNode)?.Tag)).toEqual([]);
    expect(result.programs[1].attachment!.grouped.Tags).toBeUndefined();
    expect(result.programs[0].entries.map(entry => entry.path)).toEqual([sidecar, routine].sort());
    expect(result.files.has(routine)).toBe(true);
    expect(result.files.has(sidecar)).toBe(false);
    expect(result.sidecars.has(sidecar)).toBe(true);
  });

  it.each(['<Program Name="P"/>', '<Program Name="P"><Tags/><Tags/></Program>'])
    ('diagnoses a detached tag without a unique Tags wrapper in its own descriptor', async xml => {
      const { result, snapshot } = await openWithHealthySibling({ [descriptor('P')]: xml, [tagPath('P')]: tag('Shared', 2) });
      expectHealthyController(result);
      expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'MISSING_PREVIEW_ATTACHMENT', path: tagPath('P') }));
      expect(result.files.has(tagPath('P'))).toBe(false);
      expect(snapshot.readRaw(tagPath('P'))).toEqual(encode(tag('Shared', 2)));
    });

  it('diagnoses every orphan child path without attaching it to another program or controller', async () => {
    const orphan = [tagPath('Missing'), `${directory('Missing')}/Routines/Logic.xml`, `${directory('Missing')}/Routines/Logic.st`];
    const { result, snapshot } = await openWithHealthySibling({ [descriptor('Valid')]: '<Program Name="Valid"><Tags/></Program>',
      ...Object.fromEntries(orphan.map(path => [path, '<not decoded'])), [tagPath('Valid')]: tag('Shared', 7) });
    expectHealthyController(result);
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'MISSING_PREVIEW_PROGRAM_DESCRIPTOR' }));
    for (const path of orphan) {
      expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'ORPHAN_PREVIEW_PROGRAM_ENTRY', path }));
      expect(result.files.has(path)).toBe(false);
      expect(snapshot.readRaw(path)).toEqual(encode('<not decoded'));
    }
    expect(result.programs.map(owner => owner.directory)).toEqual([directory('Valid')]);
    expect(value((result.programs[0].attachment!.grouped.Tags as XmlNode).Tag as XmlNode)).toBe('7');
    expect(((result.controller!.grouped.Tags as XmlNode).Tag as XmlNode)['@_Name']).toBe('Healthy');
  });

  it('accounts for mismatched owner-root XML beside a valid descriptor', async () => {
    const extra = descriptor('P', 'Other');
    const { result, snapshot } = await openWithHealthySibling({ [descriptor('P')]: '<Program Name="P"><Tags/></Program>', [extra]: '<Program Name="Wrong"/>', [tagPath('P')]: tag('Shared', 2) });
    expectHealthyController(result);
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'UNEXPECTED_PREVIEW_PROGRAM_DESCRIPTOR', path: extra }));
    expect(result.files.has(extra)).toBe(false);
    expect(snapshot.readRaw(extra)).toEqual(encode('<Program Name="Wrong"/>'));
    expect(array((result.controller!.grouped.Programs as XmlNode).Program).map(node => node['@_Name'])).not.toContain('Wrong');
  });

  it('preserves snapshot diagnostics for ambiguous descriptor casing and never requests rejected paths', async () => {
    const first = descriptor('P'), second = descriptor('P', 'p');
    const { result, supplied } = await open({ [first]: '<Program Name="First"><Tags/></Program>', [second]: '<Program Name="Second"><Tags/></Program>', [tagPath('P')]: tag('Shared', 2) });
    expect(result.available).toBe(false);
    for (const path of [first, second]) {
      expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'PREVIEW_PATH_COLLISION', path }));
      expect(supplied).not.toContain(path);
    }
    expect(result.programs).toHaveLength(0);
  });

  it('rejects mixed-case physical owner-directory aliases without cross-attaching their files', async () => {
    const path = tagPath('p');
    const { result } = await openWithHealthySibling({ [descriptor('P')]: '<Program Name="P"><Tags/></Program>', [path]: tag('Shared', 2) });
    expectHealthyController(result);
    for (const rejected of [descriptor('P'), path]) expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'AMBIGUOUS_PREVIEW_PROGRAM_DIRECTORY', path: rejected }));
    expect(result.programs).toHaveLength(0);
    expect(result.files.has(path)).toBe(false);
  });

  it.each([['ß', 'ss'], ['ı', 'I']])('uses native stem equality rather than uppercase expansion for %s / %s', async (folder, stem) => {
    const wrong = descriptor(folder, stem);
    const { result } = await openWithHealthySibling({ [wrong]: '<Program Name="Wrong"><Tags/></Program>', [tagPath(folder)]: tag('Shared', 2) });
    expectHealthyController(result);
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'UNEXPECTED_PREVIEW_PROGRAM_DESCRIPTOR', path: wrong }));
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'ORPHAN_PREVIEW_PROGRAM_ENTRY', path: tagPath(folder) }));
    expect(result.programs).toHaveLength(0);
  });

  it('passes complete unfamiliar descriptor roots through the wildcard route', async () => {
    const path = descriptor('Future');
    const { result } = await open({ [path]: '<FutureProgram Name="Future"><Tags/><VendorSettings Keep="yes"/></FutureProgram>', [tagPath('Future')]: tag('Shared', 2) });
    expect(result.available).toBe(true);
    const owner = result.programs[0];
    expect((result.controller!.grouped.Programs as XmlNode).FutureProgram).toBe(result.files.get(path)!.xml.FutureProgram);
    expect(owner.attachment!.grouped.VendorSettings).toEqual({ '@_Keep': 'yes' });
    expect(value((owner.attachment!.grouped.Tags as XmlNode).Tag as XmlNode)).toBe('2');
  });

  it('preserves nameless and opaque wildcard descriptors without inventing semantic metadata', async () => {
    const { result } = await open({
      [descriptor('Nameless')]: '<FutureOwner><Tags/><Vendor Keep="yes"/></FutureOwner>', [tagPath('Nameless')]: tag('Shared', 2),
      [descriptor('Opaque')]: '<OpaqueOwner>undecoded content</OpaqueOwner>',
    });
    expect(result.available).toBe(true);
    expect(result.programs).toHaveLength(2);
    expect(result.programs[0].attachment!.grouped['@_Name']).toBeUndefined();
    expect(result.programs[0].attachment!.grouped['@_MainRoutineName']).toBeUndefined();
    expect(result.programs[1].attachment).toBeUndefined();
    expect((result.controller!.grouped.Programs as XmlNode).OpaqueOwner).toBe('undecoded content');
  });

  it('diagnoses descriptors and child paths when the controller has no Programs attachment', async () => {
    const { result } = await openWithHealthySibling({ [descriptor('P')]: '<Program Name="P"><Tags/></Program>', [tagPath('P')]: tag('Shared', 2) }, false, skeleton(''));
    expectHealthyController(result);
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'MISSING_PREVIEW_ATTACHMENT', path: descriptor('P') }));
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'ORPHAN_PREVIEW_PROGRAM_ENTRY', path: tagPath('P') }));
    expect(result.files.has(descriptor('P'))).toBe(false);
    expect(result.programs).toHaveLength(0);
  });

  it('retains one operation failure across snapshot, layout and owner stages', async () => {
    const caller = new AbortController();
    caller.abort();
    const operation = createPreviewOperation({ signal: caller.signal });
    try {
      const snapshot = await capturePreviewSnapshot({ entries: [], readBytes: async () => new Uint8Array() }, operation);
      const result = readController(snapshot, classifyPreviewLayout(snapshot));
      expect(result.available).toBe(false);
      expect(result.programs).toHaveLength(0);
      expect(result.diagnostics).toEqual([expect.objectContaining({ code: 'PARSE_CANCELLED' })]);
    } finally { operation.dispose(); }
  });

  it('matches the complete native owner/tag oracle while preserving file-local source evidence', async () => {
    const { result, snapshot } = await open(nativeSource, true);
    expect(result.available).toBe(true);
    const actual = buildDocument(result.decoded!);
    const expected = parseDocumentString(readFileSync(new URL('../fixtures/exploded-preview/program-owners/reference.L5X', import.meta.url), 'utf8'), 'l5x');
    expect(actual.success).toBe(true);
    expect(expected.success).toBe(true);
    const { sourceElements: actualPhysicalEvidence, ...actualDocument } = actual.data!;
    const { sourceElements: oraclePhysicalEvidence, ...expectedDocument } = expected.data!;
    expect(actualPhysicalEvidence).toBeDefined();
    expect(oraclePhysicalEvidence).toBeDefined();
    expect(actualDocument).toEqual(expectedDocument);
    expect(actual.status).toBe(expected.status);
    expect(actual.warnings).toEqual(expected.warnings);
    for (const [path, xml] of Object.entries(nativeSource)) {
      expect(snapshot.readRaw(path)).toEqual(encode(xml));
      if (path === skeletonPath || !path.endsWith('.xml')) continue;
      expect(result.files.get(path)!.sourceElements).toEqual(readXml(xml).data!.sourceElements);
    }
  });

  it.each([
    { label: 'literal surrounding spaces', name: ' A ', main: ' Main ', nativeName: ' A ', nativeMain: ' Main ', routine: 'Main', matches: true },
    { label: 'numeric surrounding spaces', name: '&#x20;A&#32;', main: '&#32;Main&#x20;', nativeName: ' A ', nativeMain: ' Main ', routine: 'Main', matches: true },
    { label: 'decimal tab references', name: 'A&#9;Name', main: 'Main&#9;Logic', nativeName: 'A&#x9;Name', nativeMain: 'Main&#x9;Logic', routine: 'Main&#x9;Logic', matches: true },
    { label: 'decimal LF/CR references', name: 'A&#10;&#13;Name', main: 'Main&#10;&#13;Logic', nativeName: 'A&#xA;&#xD;Name', nativeMain: 'Main&#xA;&#xD;Logic', routine: 'Main&#xA;&#xD;Logic', matches: true },
    { label: 'leading/trailing numeric controls', name: '&#13;A&#9;', main: '&#9;Main&#10;', nativeName: '&#xD;A&#x9;', nativeMain: '&#x9;Main&#xA;', routine: '&#x9;Main&#xA;', matches: true },
    { label: 'numeric ASCII letters', name: '&#65;Name', main: '&#77;ain', nativeName: 'AName', nativeMain: 'Main', routine: 'Main', matches: true },
    { label: 'escaped reference text', name: 'A&amp;#9;Name', main: 'Main&amp;#9;Logic', nativeName: 'A&amp;#9;Name', nativeMain: 'Main&amp;#9;Logic', routine: 'Main&amp;#9;Logic', matches: true },
    { label: 'numeric ampersands', name: 'A&#38;Name', main: 'Main&#x26;Logic', nativeName: 'A&amp;Name', nativeMain: 'Main&amp;Logic', routine: 'Main&amp;Logic', matches: true },
    { label: 'literal attribute line whitespace', name: 'A\tName', main: 'Main\r\nLogic', nativeName: 'A Name', nativeMain: 'Main Logic', routine: 'Main Logic', matches: true },
    { label: 'plain attributes', name: 'Plain', main: 'Main', nativeName: 'Plain', nativeMain: 'Main', routine: 'Main', matches: true },
    { label: 'case-sensitive main reference', name: 'Plain', main: 'MAIN', nativeName: 'Plain', nativeMain: 'MAIN', routine: 'main', matches: false },
  ])('matches native supported program metadata for $label without changing physical evidence', async test => {
    const body = `<Description><![CDATA[Unrelated metadata]]></Description><Tags>${tag('Local', 0)}</Tags><Routines><Routine Name="${test.routine}" Type="RLL"><RLLContent/></Routine></Routines><Vendor Keep="unchanged"/>`;
    const original = `<Program Name="${test.name}" MainRoutineName="${test.main}" Disabled="false">${body}</Program>`;
    const { result, snapshot } = await open({ [descriptor('P')]: original, [`${root}/Tags/Fixture.xml`]: tag('Fixture', 0) });
    const actual = buildDocument(result.decoded!);
    const nativeXml = skeleton(`<Programs><Program Name="${test.nativeName}" MainRoutineName="${test.nativeMain}" Disabled="false">${body}</Program></Programs>`)
      .replace('<Tags/>', `<Tags>${tag('Fixture', 0)}</Tags>`);
    const expected = parseDocumentString(nativeXml, 'l5x');
    expect(actual.success).toBe(true);
    expect(expected.success).toBe(true);
    const { sourceElements: actualPhysical, ...actualDocument } = actual.data!;
    const { sourceElements: nativePhysical, ...expectedDocument } = expected.data!;
    expect(actualPhysical).toBeDefined();
    expect(nativePhysical).toBeDefined();
    expect(actualDocument).toEqual(expectedDocument);
    expect(actual.status).toBe(expected.status);
    expect(actual.warnings).toEqual(expected.warnings);
    const program = actual.data!.resources.find(resource => resource.kind === 'program')!;
    if (program.kind !== 'program') throw new Error('Missing program');
    expect(program.data.mainRoutineName === program.data.routines[0].name).toBe(test.matches);
    const file = result.files.get(descriptor('P'))!;
    const direct = readXml(original).data!;
    expect(file.sourceElements).toEqual(direct.sourceElements);
    expect(file.ordered).toEqual(direct.ordered);
    expect(snapshot.readRaw(descriptor('P'))).toEqual(encode(original));
  });

  it.each([
    '<Program Name="Bad<" MainRoutineName="Main"><Tags/></Program>',
    '<Program Name="P" MainRoutineName="&#0;"><Tags/></Program>',
    '<Program Name MainRoutineName="Main"><Tags/></Program>',
  ])('diagnoses uninterpretable program metadata without attaching its child files', async original => {
    const { result, snapshot } = await openWithHealthySibling({ [descriptor('P')]: original, [tagPath('P')]: tag('Shared', 2) });
    expectHealthyController(result);
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'INVALID_XML', path: descriptor('P') }));
    expect(snapshot.readRaw(tagPath('P'))).toEqual(encode(tag('Shared', 2)));
    expect(result.programs).toHaveLength(0);
    expect(result.files.has(tagPath('P'))).toBe(false);
    expect(snapshot.readRaw(descriptor('P'))).toEqual(encode(original));
  });
});
