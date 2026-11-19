import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { capturePreviewSnapshot } from '../../src/parsers/exploded-preview/inventory';
import { createPreviewOperation } from '../../src/parsers/exploded-preview/operation';
import { classifyPreviewLayout } from '../../src/parsers/exploded-preview/v2/layout';
import { L5X_TAG_DATA_VALUE_ORDER } from '../../src/parsers/l5x/l5x-types';
import type { PreviewController } from '../../src/parsers/exploded-preview/v2/controller';
import type { OrderedXmlNode, XmlNode } from '../../src/parsers/l5x/read-xml';

const root = 'RSLogix5000Content';
const skeletonPath = `${root}/${root}.xml`;
const optionsPath = `${root}/export-options.yaml`;
const options = 'schema_version: 2\nserialization_format: Xml\nxml_attribute_per_line: false\nomit_export_date: true\nunsafe_skip_dependency_check: false\n';
const encode = (value: string) => new TextEncoder().encode(value);
const skeleton = (children = '<DataTypes/><Tags/><Tasks/><Trends/><AlarmDefinitions/><DataLogs/>') =>
  `<?xml version="1.0" encoding="UTF-8"?>\r\n<RSLogix5000Content SchemaRevision="1.0" SoftwareRevision="34.00"><Controller Name="DayOfWeek" ProcessorType="1756-L81E">${children}<EthernetPorts><EthernetPort Port="2"/></EthernetPorts><QuickWatchLists><QuickWatchList Name="Watch"/></QuickWatchLists></Controller></RSLogix5000Content>`;
async function capture(payloads: Record<string, string | Uint8Array>, reverse = false) {
  const files = Object.fromEntries(Object.entries({ [optionsPath]: options, [skeletonPath]: skeleton(), ...payloads })
    .map(([path, value]) => [path, typeof value === 'string' ? encode(value) : value]));
  const entries = Object.entries(files).map(([path, value]) => ({ path, sizeBytes: value.byteLength }));
  return capturePreviewSnapshot({ entries: reverse ? entries.reverse() : entries, readBytes: async path => files[path] });
}
const children = (node: OrderedXmlNode, name: string) => node[name] as OrderedXmlNode[];
const element = (nodes: OrderedXmlNode[], name: string) => nodes.find(node => name in node)!;
const array = (value: unknown): XmlNode[] => value === undefined ? [] : Array.isArray(value) ? value : [value as XmlNode];

const healthyPath = `${root}/Tags/Healthy.xml`;
const healthyTag = '<Tag Name="Healthy"/>';
function expectHealthyTag(result: PreviewController) {
  expect(result.available).toBe(true);
  expect((result.controller!.grouped.Tags as XmlNode).Tag).toBe(result.files.get(healthyPath)!.xml.Tag);
  expect(((result.controller!.grouped.Tags as XmlNode).Tag as XmlNode)['@_Name']).toBe('Healthy');
  const node = element(children(element(result.controller!.ordered, 'Tags'), 'Tags'), 'Tag');
  expect(result.origins.get(node)).toMatchObject({ path: healthyPath, sourceElement: { sourcePath: '/Tag' } });
}

describe('v2 controller skeleton and shared flat XML attachments', () => {
  it.each(['previous', 'current'])('attaches the authored DayOfWeek %s flat families under the original skeleton', async side => {
    const { readController } = await import('../../src/parsers/exploded-preview/v2/controller');
    const fixture = new URL(`../fixtures/exploded-preview/day-of-week/${side}.preview/`, import.meta.url);
    const manifest = JSON.parse(readFileSync(new URL('manifest.json', fixture), 'utf8'));
    const entries = manifest.files as Array<{ path: string; sizeBytes: number }>;
    const snapshot = await capturePreviewSnapshot({ entries, readBytes: async path => readFileSync(new URL(path, fixture)) });
    const result = readController(snapshot, classifyPreviewLayout(snapshot));
    expect(result.available).toBe(true);
    const controller = result.controller!.grouped;
    expect(controller['@_Name']).toBe('DayOfWeekFixture');
    expect(array((controller.Tags as XmlNode).Tag).map(tag => tag['@_Name'])).toContain('Test_CurrentDate');
    expect(array((controller.DataTypes as XmlNode).DataType)).toHaveLength(1);
    expect(array((controller.Tasks as XmlNode).Task)[0]).toMatchObject({ '@_Name': 'MainTask',
      ScheduledPrograms: { ScheduledProgram: { '@_Name': 'MainProgram' } } });
    expect([...result.files.keys()]).toContain(`${root}/Programs/MainProgram/Routines/Test_DOW.xml`);
    expect(snapshot.readRaw(skeletonPath)).toEqual(new Uint8Array(readFileSync(new URL(skeletonPath, fixture))));
  });

  it('preserves metadata and inline content, appending filename-sorted fragments without sorting their descendants', async () => {
    const { readController } = await import('../../src/parsers/exploded-preview/v2/controller');
    const payloads = {
      [skeletonPath]: skeleton('<DataTypes><DataType Name="Inline"/></DataTypes><Tags/><Tasks/><Trends/><AlarmDefinitions/><DataLogs/>'),
      [`${root}/DataTypes/z.xml`]: '<DataType Name="Z"><Members><Member Name="ZFirst"/><Member Name="ASecond"/></Members></DataType>',
      [`${root}/DataTypes/A.xml`]: '<DataType Name="A"/>',
      [`${root}/Tasks/Main.xml`]: '<Task Name="Main"><ScheduledPrograms><ScheduledProgram Name="Z"/><ScheduledProgram Name="A"/></ScheduledPrograms></Task>',
      [`${root}/Trends/T.xml`]: '<Trend Name="T"><Pens><Pen Name="Z"/><Pen Name="A"/></Pens></Trend>',
    };
    const first = await capture(payloads);
    const result = readController(first, classifyPreviewLayout(first));
    const controller = result.controller!.grouped;
    expect(result.available).toBe(true);
    expect(result.decoded!.xml.RSLogix5000Content).toMatchObject({ '@_SoftwareRevision': '34.00' });
    expect(controller).toMatchObject({ '@_Name': 'DayOfWeek', '@_ProcessorType': '1756-L81E',
      EthernetPorts: { EthernetPort: { '@_Port': '2' } }, QuickWatchLists: { QuickWatchList: { '@_Name': 'Watch' } } });
    expect(array((controller.DataTypes as XmlNode).DataType).map(node => node['@_Name'])).toEqual(['Inline', 'A', 'Z']);
    const typeZ = array((controller.DataTypes as XmlNode).DataType)[2];
    expect(array((typeZ.Members as XmlNode).Member).map(node => node['@_Name'])).toEqual(['ZFirst', 'ASecond']);
    const task = array((controller.Tasks as XmlNode).Task)[0];
    expect(array((task.ScheduledPrograms as XmlNode).ScheduledProgram).map(node => node['@_Name'])).toEqual(['Z', 'A']);
    const trend = array((controller.Trends as XmlNode).Trend)[0];
    expect(array((trend.Pens as XmlNode).Pen).map(node => node['@_Name'])).toEqual(['Z', 'A']);
    const orderedTypes = children(element(result.controller!.ordered, 'DataTypes'), 'DataTypes');
    expect(orderedTypes.map(node => (node[':@'] as XmlNode)['@_Name'])).toEqual(['Inline', 'A', 'Z']);
    const reversed = await capture(payloads, true);
    const other = readController(reversed, classifyPreviewLayout(reversed));
    expect(other.decoded!.xml).toEqual(result.decoded!.xml);
    expect(other.decoded!.ordered).toEqual(result.decoded!.ordered);
  });

  // Expected signs captured with .NET 10.0.12 StringComparer.OrdinalIgnoreCase,
  // the exact comparer used in pinned L5xImploder.GetElementsFromDirectory.
  it.each([
    ['a', 'a.b', -1], ['a10', 'a2', -1], ['a', 'A', 0],
    ['ß', 'ss', 1], ['ß', 'ẞ', -1], ['é', 'É', 0], ['é', 'e\u0301', 1],
    ['σ', 'ς', 0], ['σ', 'Σ', 0], ['ı', 'I', 1], ['İ', 'I', 1], ['ſ', 'S', 1],
    ['ﬁ', 'fi', 1], ['ﬃ', 'ffi', 1], ['K', 'K', 1], ['Ω', 'Ω', 1],
    ['\u{10428}', '\u{10400}', 0], ['\u{104D8}', '\u{104B0}', 0],
    ['\u{10400}', '\uFFFF', 1], ['\u{10400}', '\uE000', 1],
    ['ᾀ', 'ᾈ', 0], ['ᾳ', 'ᾼ', 0], ['ῃ', 'ῌ', 0], ['ῳ', 'ῼ', 0],
    ['\uA7CF', '\uA7CE', 1], ['\u{16EBB}', '\u{16EA0}', 1],
  ])('matches native ordinal-ignore-case stem comparison for %s / %s', async (left, right, expected) => {
    const { compareProducerNames } = await import('../../src/parsers/exploded-preview/v2/shared/read-xml-collection');
    expect(Math.sign(compareProducerNames(String(left), String(right)))).toBe(expected);
  });

  it('sorts by producer base filename without the XML extension, including prefix and Unicode names', async () => {
    const { readController } = await import('../../src/parsers/exploded-preview/v2/controller');
    const names = ['ﬁ', 'ß', 'z', 'a.b', 'a', 'é', 'e\u0301', 'Ω', '𐐨'];
    const payloads = Object.fromEntries(names.map(name => [`${root}/Tags/${name}.xml`, `<Tag Name="${name}"/>`]));
    const first = await capture(payloads, true);
    const result = readController(first, classifyPreviewLayout(first));
    expect(result.available).toBe(true);
    const expected = ['a', 'a.b', 'e\u0301', 'z', 'é', 'ß', 'Ω', 'ﬁ', '𐐨'];
    expect(array((result.controller!.grouped.Tags as XmlNode).Tag).map(tag => tag['@_Name'])).toEqual(expected);
    const other = await capture(payloads);
    expect(readController(other, classifyPreviewLayout(other)).decoded!.ordered).toEqual(result.decoded!.ordered);
  });

  it('preserves whole unfamiliar alarm/data-log subtrees and node-identity local origins including primitive leaves', async () => {
    const { readController } = await import('../../src/parsers/exploded-preview/v2/controller');
    const alarmPath = `${root}/AlarmDefinitions/Alarm.xml`;
    const logPath = `${root}/DataLogs/Log.xml`;
    const snapshot = await capture({
      [alarmPath]: '<FutureAlarm Name=" Alarm " Vendor="keep"><Member Sequence="9"/><Unfamiliar/><Text>payload</Text></FutureAlarm>',
      [logPath]: '<DataLog Name="Log"><Settings Future="yes"/><Pens><Pen Name="Z"/><Pen Name="A"/></Pens></DataLog>',
    });
    const result = readController(snapshot, classifyPreviewLayout(snapshot));
    expect(result.available).toBe(true);
    const alarm = (result.controller!.grouped.AlarmDefinitions as XmlNode).FutureAlarm;
    expect(alarm).toBe(result.files.get(alarmPath)!.xml.FutureAlarm);
    const orderedAlarm = element(children(element(result.controller!.ordered, 'AlarmDefinitions'), 'AlarmDefinitions'), 'FutureAlarm');
    expect(orderedAlarm).toBe(element(result.files.get(alarmPath)!.ordered, 'FutureAlarm'));
    expect(result.origins.get(orderedAlarm)).toMatchObject({ path: alarmPath,
      sourceElement: { sourcePath: '/FutureAlarm', attributes: { Name: ' Alarm ', Vendor: 'keep' } } });
    const primitiveLeaf = element(children(orderedAlarm, 'FutureAlarm'), 'Unfamiliar');
    expect((alarm as XmlNode).Unfamiliar).toBe('');
    expect(result.origins.get(primitiveLeaf)).toMatchObject({ path: alarmPath,
      sourceElement: { sourcePath: '/FutureAlarm/Unfamiliar[1]', parentPath: '/FutureAlarm' } });
    expect((result.controller!.grouped.DataLogs as XmlNode).DataLog).toBe(result.files.get(logPath)!.xml.DataLog);
    const skeletonController = element(children(element(result.decoded!.ordered, root), root), 'Controller');
    expect(result.origins.get(skeletonController)?.path).toBe(skeletonPath);
  });

  it('keeps shared decoder failures path-specific and retains the original safe bytes', async () => {
    const { readController } = await import('../../src/parsers/exploded-preview/v2/controller');
    const path = `${root}/AlarmDefinitions/Malformed.xml`;
    const original = '<FutureAlarm><Unfinished></FutureAlarm>';
    const snapshot = await capture({ [path]: original, [healthyPath]: healthyTag });
    const result = readController(snapshot, classifyPreviewLayout(snapshot));
    expectHealthyTag(result);
    expect(result.files.has(path)).toBe(false);
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'INVALID_XML', path }));
    expect(snapshot.readRaw(path)).toEqual(encode(original));
  });

  it('keeps decorated interleaving, symbols and the BOM/CRLF physical original while skipping the XML declaration', async () => {
    const { readController } = await import('../../src/parsers/exploded-preview/v2/controller');
    const path = `${root}/Tags/Decorated.xml`;
    const original = encode('\uFEFF<?xml version="1.0"?>\r\n<Tag Name="Decorated" DataType="DINT"><Data Format="Decorated"><DataValue DataType="DINT" Value="1"/><Structure DataType="Pair"><DataValueMember Name="Z" DataType="DINT" Value="9"/></Structure><DataValue DataType="DINT" Value="2"/></Data></Tag>\r\n');
    const snapshot = await capture({ [path]: original });
    const result = readController(snapshot, classifyPreviewLayout(snapshot));
    expect(result.available).toBe(true);
    const tag = (result.controller!.grouped.Tags as XmlNode).Tag as XmlNode;
    expect(tag).toBe(result.files.get(path)!.xml.Tag);
    const orderedValues = (tag.Data as XmlNode)[L5X_TAG_DATA_VALUE_ORDER as unknown as string] as Array<{ kind: string }>;
    expect(orderedValues.map(value => value.kind)).toEqual(['atomic', 'structure', 'atomic']);
    expect(Object.getOwnPropertyDescriptor(tag.Data, L5X_TAG_DATA_VALUE_ORDER)?.enumerable).toBe(false);
    expect(result.files.get(path)!.content.startsWith('\uFEFF')).toBe(true);
    expect(result.files.get(path)!.content).toContain('\r\n');
    expect(snapshot.readRaw(path)).toEqual(original);
    const orderedTag = element(children(element(result.controller!.ordered, 'Tags'), 'Tags'), 'Tag');
    expect(result.origins.get(orderedTag)?.sourceElement.sourcePath).toBe('/Tag');
  });

  it.each([
    [new Uint8Array([...encode('<Tag Name="'), 0xff, ...encode('"/>')]), 'INVALID_PREVIEW_XML_ENCODING'],
    [new Uint8Array([...encode('<Tag><Description>'), 0xc3, ...encode('</Description></Tag>')]), 'INVALID_PREVIEW_XML_ENCODING'],
    [encode('<?xml version="1.0" encoding="UTF-16"?><Tag Name="A"/>'), 'UNSUPPORTED_PREVIEW_XML_ENCODING'],
    [encode('<?xml version="1.0" encoding="ISO-8859-1"?><Tag Name="é"/>'), 'UNSUPPORTED_PREVIEW_XML_ENCODING'],
    [new Uint8Array([...encode('<?xml version="1.0" encoding="ISO-8859-1"?><Tag Name="'), 0xe9, ...encode('"/>')]), 'INVALID_PREVIEW_XML_ENCODING'],
  ])('rejects invalid or unsupported physical XML encoding while retaining the exact original', async (original, code) => {
    const { readController } = await import('../../src/parsers/exploded-preview/v2/controller');
    const path = `${root}/Tags/Encoding.xml`;
    const snapshot = await capture({ [path]: original, [healthyPath]: healthyTag });
    const result = readController(snapshot, classifyPreviewLayout(snapshot));
    expectHealthyTag(result);
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code, path }));
    expect(result.files.has(path)).toBe(false);
    expect(snapshot.readRaw(path)).toEqual(original);
    expect(snapshot.operation.failure).toBeUndefined();
  });

  it.each([
    '<Tag Name="é"/>',
    '<?xml version="1.0"?><Tag Name="é"/>',
    '<?xml version="1.0" encoding="UTF-8"?><Tag Name="é"/>',
    '\uFEFF<?xml version="1.0" encoding="utf-8"?>\r\n<Tag Name="é"/>',
    '<?xml version="1.0" encoding="uTf-8"?><Tag Name="é"/>',
  ])('supports UTF-8 bytes with optional BOM and consistent declarations', async original => {
    const { readController } = await import('../../src/parsers/exploded-preview/v2/controller');
    const path = `${root}/Tags/Encoding.xml`;
    const snapshot = await capture({ [path]: original });
    const result = readController(snapshot, classifyPreviewLayout(snapshot));
    expect(result.available).toBe(true);
    expect(result.files.get(path)!.content).toBe(original);
    expect((result.controller!.grouped.Tags as XmlNode).Tag).toMatchObject({ '@_Name': 'é' });
    expect(snapshot.readRaw(path)).toEqual(encode(original));
  });

  it.each([
    '<?xml version="1.1"?><Tag/>',
    '<?xml?><Tag/>',
    '<?xml version=""?><Tag/>',
    '<?xml version="1.0" version="1.0"?><Tag/>',
    '<?xml version="1.0" encoding="UTF-8" encoding="UTF-8"?><Tag/>',
    '<?xml encoding="UTF-8" version="1.0"?><Tag/>',
    '<?xml standalone="yes" version="1.0"?><Tag/>',
    '<?xml version="1.0" unknown="value"?><Tag/>',
    '<?xml version="1.0" standalone="maybe"?><Tag/>',
    '<?xml version="1.0" standalone="true"?><Tag/>',
    '<?xml version="1.0" standalone="YES"?><Tag/>',
    '<?xml version="1.0" standalone="yes" encoding="UTF-8"?><Tag/>',
    '<?xml version="1.0" ENCODING="UTF-16"?><Tag/>',
    '<?xml\u00A0version="1.0"?><Tag/>',
    '<?XML version="1.0"?><Tag/>',
    '<?xMl version="1.0"?><Tag/>',
    '<Tag><?XML version="1.0"?></Tag>',
    '<?xml version="1.0"?><Tag><?XML version="1.0"?></Tag>',
    '<?other?><Tag><?xMl version="1.0"?></Tag>',
  ])('rejects invalid XML declaration grammar or reserved PI placement: %s', async original => {
    const { readController } = await import('../../src/parsers/exploded-preview/v2/controller');
    const path = `${root}/Tags/Declaration.xml`;
    const snapshot = await capture({ [path]: original, [healthyPath]: healthyTag });
    const result = readController(snapshot, classifyPreviewLayout(snapshot));
    expectHealthyTag(result);
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'INVALID_PREVIEW_XML_DECLARATION', path }));
    expect(result.files.has(path)).toBe(false);
    expect(snapshot.readRaw(path)).toEqual(encode(original));
    expect(snapshot.operation.failure).toBeUndefined();
  });

  it.each([
    '<?xml version=\'1.0\' standalone=\'yes\'?><Tag/>',
    '\uFEFF<?xml\tversion \t=\r\n"1.0"\r\nencoding=\'uTf-8\' standalone = "no" \t?>\r\n<Tag/>',
    '<?other encoding="UTF-16"?><Tag/>',
    '<Tag><?other version="1.1"?></Tag>',
    '<?xml-stylesheet type="text/xsl" href="example.xsl"?><Tag/>',
    '<!-- <?XML version="1.1"?> --><Tag/>',
    '<Tag><![CDATA[<?XML version="1.1" encoding="UTF-16"?>]]></Tag>',
    '<?xml version="1.0"?><!-- <?XML?> --><Tag><![CDATA[<?xMl?>]]></Tag>',
  ])('preserves valid declarations, ordinary PIs and declaration-like comment/CDATA text', async original => {
    const { readController } = await import('../../src/parsers/exploded-preview/v2/controller');
    const path = `${root}/Tags/Declaration.xml`;
    const snapshot = await capture({ [path]: original });
    const result = readController(snapshot, classifyPreviewLayout(snapshot));
    expect(result.available).toBe(true);
    expect(result.files.get(path)!.content).toBe(original);
    expect(snapshot.readRaw(path)).toEqual(encode(original));
  });

  it('keeps an empty collection logically empty and shares the tag rule with an explicit program parent', async () => {
    const { readController } = await import('../../src/parsers/exploded-preview/v2/controller');
    const { findXmlAttachment, readXmlCollection } = await import('../../src/parsers/exploded-preview/v2/shared/read-xml-collection');
    const path = `${root}/Programs/P/Tags/Local.xml`;
    const snapshot = await capture({ [path]: '<Tag Name="Local"/>' });
    // The shared reader can target a separate explicit owner; this controller
    // fixture has no program descriptor and must not claim its orphan tag.
    const controllerSnapshot = await capture({});
    const result = readController(controllerSnapshot, classifyPreviewLayout(controllerSnapshot));
    expect(result.available).toBe(true);
    expect(array((result.controller!.grouped.Tags as XmlNode)?.Tag)).toEqual([]);
    const owner = snapshot.operation.decodeXml('<Program Name="P"><Tags/></Program>', 'owner.xml').data!;
    const program = findXmlAttachment({ grouped: owner.xml, ordered: owner.ordered }, 'Program')!;
    const state = { files: new Map(), origins: new Map(), diagnostics: [] };
    readXmlCollection(snapshot, [{ path }], findXmlAttachment(program, 'Tags'), state, 5);
    expect(state.diagnostics).toEqual([]);
    expect((program.grouped.Tags as XmlNode).Tag).toMatchObject({ '@_Name': 'Local' });
    expect(state.files.has(path)).toBe(true);
    expect((result.controller!.grouped.Tags as XmlNode)?.Tag).toBeUndefined();
  });

  it.each([
    ['<Controller Name="A"><DataTypes/></Controller>', true],
    ['<Controller Name="A"><Tags>meaningful text</Tags></Controller>', true],
    ['<Controller Name="A"><Tags/><Tags/></Controller>', true],
    ['<Controller Name="A"><Tags/></Controller><Controller Name="B"><Tags/></Controller>', false],
  ] as const)('diagnoses each detached file without a unique valid attachment: %s', async (content, available) => {
    const { readController } = await import('../../src/parsers/exploded-preview/v2/controller');
    const path = `${root}/Tags/Detached.xml`;
    const original = '<Tag Name="Detached"/>';
    const snapshot = await capture({ [skeletonPath]: `<RSLogix5000Content>${content}</RSLogix5000Content>`, [path]: original });
    const result = readController(snapshot, classifyPreviewLayout(snapshot));
    expect(result.available).toBe(available);
    if (available) {
      expect(result.controller!.grouped['@_Name']).toBe('A');
      const controller = element(children(element(result.decoded!.ordered, root), root), 'Controller');
      expect(result.origins.get(controller)?.path).toBe(skeletonPath);
    } else {
      expect(result.controller).toBeUndefined();
      expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'INVALID_PREVIEW_SKELETON', path: skeletonPath }));
    }
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'MISSING_PREVIEW_ATTACHMENT', path }));
    expect(result.files.has(path)).toBe(false);
    expect(snapshot.readRaw(path)).toEqual(encode(original));
  });

  it('uses the same cumulative operation for all decoded files and leaves disposal to its owner', async () => {
    const { readController } = await import('../../src/parsers/exploded-preview/v2/controller');
    const snapshot = await capture({ [`${root}/Tags/A.xml`]: '<Tag Name="A"/>' });
    const dispose = vi.spyOn(snapshot.operation, 'dispose');
    const before = snapshot.operation.usage;
    const result = readController(snapshot, classifyPreviewLayout(snapshot));
    expect(result.available).toBe(true);
    expect(snapshot.operation.usage.bytes).toBe(before.bytes);
    expect(snapshot.operation.usage.xmlNodes).toBe([...result.files.values()].reduce((sum, file) => sum + file.sourceElements.length, 0));
    expect(dispose).not.toHaveBeenCalled();
    const limited = createPreviewOperation({ resourceLimits: { maxXmlNodes: 2 } });
    const limitedSnapshot = await capturePreviewSnapshot({ entries: [{ path: skeletonPath, sizeBytes: encode(skeleton()).byteLength },
      { path: optionsPath, sizeBytes: encode(options).byteLength }], readBytes: async path => encode(path === skeletonPath ? skeleton() : options) }, limited);
    expect(readController(limitedSnapshot, classifyPreviewLayout(limitedSnapshot))).toMatchObject({ available: false,
      diagnostics: [expect.objectContaining({ code: 'XML_NODE_LIMIT_EXCEEDED', path: skeletonPath })] });
    limited.dispose();
  });
});
