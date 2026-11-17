import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseDocumentString } from '../../src';
import nativeCases from '../fixtures/exploded-preview/module-ordering/cases.json';
import { capturePreviewSnapshot } from '../../src/parsers/exploded-preview/inventory';
import { classifyPreviewLayout } from '../../src/parsers/exploded-preview/v2/layout';
import { readController } from '../../src/parsers/exploded-preview/v2/controller';
import type { OrderedXmlNode, XmlNode } from '../../src/parsers/l5x/read-xml';
import { readXml } from '../../src/parsers/l5x/read-xml';
import { buildDocument } from '../../src/parsers/l5x/build-document';
import { readSourceAttributes } from '../../src/parsers/l5x/l5x-types';

const root = 'RSLogix5000Content';
const skeletonPath = `${root}/${root}.xml`;
const optionsPath = `${root}/export-options.yaml`;
const options = 'schema_version: 2\nserialization_format: Xml\nxml_attribute_per_line: false\nomit_export_date: true\nunsafe_skip_dependency_check: false\n';
const encode = (value: string) => new TextEncoder().encode(value);
const modulePath = (stem: string) => `${root}/Modules/${stem}.xml`;
async function open(modules: Record<string, string>, inline = '', reverse = false, omitParent = false, healthy = false) {
  const files = {
    [optionsPath]: options,
    [skeletonPath]: `<RSLogix5000Content SchemaRevision="1.0" SoftwareRevision="34.01" TargetName="Fixture" TargetType="Controller"><Controller Name="Fixture">${healthy ? '<Tags><Tag Name="Healthy"/></Tags>' : ''}${omitParent ? '' : `<Modules>${inline}</Modules>`}</Controller></RSLogix5000Content>`,
    ...Object.fromEntries(Object.entries(modules).map(([stem, xml]) => [modulePath(stem), xml])),
  };
  const entries = Object.entries(files).map(([path, text]) => ({ path, sizeBytes: encode(text).byteLength }));
  const snapshot = await capturePreviewSnapshot({ entries: reverse ? entries.reverse() : entries, readBytes: async path => encode(files[path]) });
  return { snapshot, result: readController(snapshot, classifyPreviewLayout(snapshot)) };
}
function orderedModules(result: ReturnType<typeof readController>): OrderedXmlNode[] {
  return result.controller?.ordered.find(node => 'Modules' in node)?.Modules as OrderedXmlNode[] ?? [];
}
const attributes = (node: OrderedXmlNode) => node[':@'] as XmlNode ?? {};
const markers = (result: ReturnType<typeof readController>) => orderedModules(result).map(node => attributes(node)['@_Marker']);
const members = (value: unknown) => value === undefined ? [] : Array.isArray(value) ? value : [value];

const openWithHealthySibling = (modules: Record<string, string>, inline = '', reverse = false, omitParent = false) =>
  open(modules, inline, reverse, omitParent, true);
function expectHealthyController(result: ReturnType<typeof readController>) {
  expect(result.available).toBe(true);
  expect((result.controller!.grouped.Tags as XmlNode).Tag).toMatchObject({ '@_Name': 'Healthy' });
  const tags = result.controller!.ordered.find(node => 'Tags' in node)!.Tags as OrderedXmlNode[];
  const healthy = tags.find(node => 'Tag' in node)!;
  expect(result.origins.get(healthy)).toMatchObject({ path: skeletonPath });
}

describe('producer-compatible detached module ordering', () => {
  it('visits root, child, then grandchild despite their reverse stem order, retaining subtree and source identity', async () => {
    const modules = {
      'a-grand': '<Module Name="Grand" ParentModule="Child" Marker="grand"><Ports><Port Id="9"/><Port Id="1"/></Ports></Module>',
      'b-child': '<Module Name="Child" ParentModule="Root" Marker="child"/>',
      'z-root': '<Module Name="Root" ParentModule="Root" Marker="root"/>',
    };
    const { snapshot, result } = await open(modules);
    expect(result.available).toBe(true);
    expect(markers(result)).toEqual(['root', 'child', 'grand']);
    const nodes = orderedModules(result);
    expect(nodes.map(node => result.origins.get(node)?.path)).toEqual(['z-root', 'b-child', 'a-grand'].map(modulePath));
    const grouped = members((result.controller!.grouped.Modules as XmlNode).Module) as XmlNode[];
    expect(grouped[2]).toBe(result.files.get(modulePath('a-grand'))!.xml.Module);
    expect(grouped[2]).toMatchObject({ '@_ParentModule': 'Child', Ports: { Port: [{ '@_Id': '9' }, { '@_Id': '1' }] } });
    expect(nodes[2]).toBe(result.files.get(modulePath('a-grand'))!.ordered.find(node => 'Module' in node));
    expect(snapshot.readRaw(modulePath('a-grand'))).toEqual(encode(modules['a-grand']));
  });

  it('matches the pinned stable DFS for independent modules and siblings under reversed enumeration', async () => {
    const modules = {
      'a-child2': '<Module Name="Child2" ParentModule="Parent" Marker="child2"/>',
      'b-independent': '<Module Name="Independent" ParentModule="External" Marker="independent"/>',
      'c-child1': '<Module Name="Child1" ParentModule="Parent" Marker="child1"/>',
      'z-parent': '<Module Name="Parent" ParentModule="Parent" Marker="parent"/>',
    };
    const first = await open(modules);
    const reversed = await open(modules, '', true);
    expect(first.result.available).toBe(true);
    expect(markers(first.result)).toEqual(['parent', 'child2', 'independent', 'child1']);
    expect(reversed.result.decoded!.ordered).toEqual(first.result.decoded!.ordered);
  });

  it.each([
    ['Root', 'Root', ['root', 'child']],
    ['Root', 'root', ['child', 'root']],
    [' Root ', 'Root', ['child', 'root']],
    [' Root ', ' Root ', ['root', 'child']],
    [' ', ' ', ['root', 'child']],
  ])('matches exact untrimmed Name %j to ParentModule %j', async (name, parent, expected) => {
    const { result } = await open({
      'a-child': `<Module Name="Child" ParentModule="${parent}" Marker="child"/>`,
      'z-root': `<Module Name="${name}" ParentModule="${name}" Marker="root"/>`,
    });
    expect(result.available).toBe(true);
    expect(markers(result)).toEqual(expected);
    const rootNode = orderedModules(result).find(node => attributes(node)['@_Marker'] === 'root')!;
    expect(result.origins.get(rootNode)?.sourceElement.attributes.Name).toBe(name);
    expect(attributes(rootNode)['@_Name']).toBe(name);
    const grouped = result.files.get(modulePath('z-root'))!.xml.Module as XmlNode;
    expect(grouped['@_Name']).toBe(name.trim());
  });

  it('ignores self and absent named parents, then appends empty and absent names in stem order', async () => {
    const { result, snapshot } = await open({
      'a-empty': '<Module Name="" ParentModule="Self" Marker="empty"/>',
      'b-missing': '<Module Name="Missing" ParentModule="External" Marker="missing"/>',
      'c-self': '<Module Name="Self" ParentModule="Self" Marker="self"/>',
      'd-absent': '<Module ParentModule="Self" Marker="absent"/>',
    });
    expect(result.available).toBe(true);
    expect(markers(result)).toEqual(['missing', 'self', 'empty', 'absent']);
    expect(snapshot.readRaw(modulePath('b-missing'))).toEqual(encode('<Module Name="Missing" ParentModule="External" Marker="missing"/>'));
  });

  it.each([
    ['Root\tPart', 'Root Part', ['root', 'child'], 'Root Part'],
    ['Root\r\nPart', 'Root Part', ['root', 'child'], 'Root Part'],
    ['Root\rPart', 'Root Part', ['root', 'child'], 'Root Part'],
    ['Root\nPart', 'Root Part', ['root', 'child'], 'Root Part'],
    ['Root&#x9;Part', 'Root&#9;Part', ['root', 'child'], 'Root&#x9;Part'],
    ['Root&#x9;Part', 'Root Part', ['child', 'root'], 'Root&#x9;Part'],
    ['Root&#10;Part', 'Root\nPart', ['child', 'root'], 'Root&#xA;Part'],
    ['Root&amp;#9;Part', 'Root&#9;Part', ['child', 'root'], 'Root&amp;#9;Part'],
    ['Root&amp;#9;Part', 'Root&amp;#9;Part', ['root', 'child'], 'Root&amp;#9;Part'],
    ['Root&#38;#9;Part', 'Root&amp;#9;Part', ['root', 'child'], 'Root&amp;#9;Part'],
    ['Root&#x41;Part', 'RootAPart', ['root', 'child'], 'RootAPart'],
    ['Root&amp;#x41;Part', 'RootAPart', ['child', 'root'], 'Root&amp;#x41;Part'],
    ['Root&amp;&quot;&apos;&lt;&gt;Part', 'Root&#38;&#34;&#39;&#60;&#62;Part', ['root', 'child'], 'Root&amp;&quot;&apos;&lt;&gt;Part'],
  ])('uses native attribute semantics for graph keys %j / %j without changing evidence', async (name, parent, expected, nativeName) => {
    const original = `<Module Name="${name}" ParentModule="${name}" Marker="root"/>`;
    const { result, snapshot } = await open({
      'a-child': `<Module Name="Child" ParentModule="${parent}" Marker="child"/>`,
      'z-root': original,
    });
    expect(result.available).toBe(true);
    expect(markers(result)).toEqual(expected);
    const physical = result.files.get(modulePath('z-root'))!;
    const direct = readXml(original).data!;
    // Grouped metadata uses native-serialized XML values. Original declarations
    // remain in the physical headers, ordered values, origins and captured bytes.
    const native = readXml(`<Module Name="${nativeName}" ParentModule="${nativeName}" Marker="root"/>`).data!;
    expect(readSourceAttributes(physical.xml.Module)).toEqual(native.sourceElements[0].attributes);
    const rootNode = orderedModules(result).find(node => attributes(node)['@_Marker'] === 'root')!;
    expect(result.origins.get(rootNode)!.sourceElement.attributes).toEqual(direct.sourceElements[0].attributes);
    expect(result.origins.get(rootNode)!.sourceElement).toBe(physical.sourceElements[0]);
    expect(physical.ordered).toEqual(direct.ordered);
    expect(physical.sourceElements).toEqual(direct.sourceElements);
    expect(snapshot.readRaw(modulePath('z-root'))).toEqual(encode(original));
  });

  it('reads only root attributes past BOM, PIs and comments while respecting both quotes and embedded >', async () => {
    const original = '\uFEFF<?xml version="1.0"?>\r\n<?other Name="Fake>Value"?><!-- <Module Name="Wrong"> --><Module Label=">" Name=\'Root>Part\' ParentModule=\'Root>Part\' Marker="root"><Port Name="Wrong"/></Module>';
    const { result, snapshot } = await open({
      'a-child': '<Module Name="Child" ParentModule="Root>Part" Marker="child"/>',
      'z-root': original,
    });
    expect(result.available).toBe(true);
    expect(markers(result)).toEqual(['root', 'child']);
    expect(result.files.get(modulePath('z-root'))!.content).toBe(original);
    expect(snapshot.readRaw(modulePath('z-root'))).toEqual(encode(original));
  });

  it.each(nativeCases)('matches the complete logical document against the native $id L5X oracle', async test => {
    const { result, snapshot } = await open(test.files);
    const actual = buildDocument(result.decoded!);
    const oracle = readFileSync(new URL(`../fixtures/exploded-preview/module-ordering/oracles/${test.id}.L5X`, import.meta.url), 'utf8');
    const expected = parseDocumentString(oracle, 'l5x');
    expect(actual.success).toBe(true);
    expect(expected.success).toBe(true);
    const { sourceElements: actualPhysicalEvidence, ...actualDocument } = actual.data!;
    const { sourceElements: oraclePhysicalEvidence, ...expectedDocument } = expected.data!;
    expect(actualPhysicalEvidence).toBeDefined();
    expect(oraclePhysicalEvidence).toBeDefined();
    expect(actualDocument).toEqual(expectedDocument);
    expect(actual.status).toBe(expected.status);
    expect(actual.warnings).toEqual(expected.warnings);
    for (const [stem, xml] of Object.entries(test.files)) {
      const file = result.files.get(modulePath(stem))!;
      const direct = readXml(xml).data!;
      expect(file.ordered).toEqual(direct.ordered);
      expect(file.sourceElements).toEqual(direct.sourceElements);
      expect(snapshot.readRaw(modulePath(stem))).toEqual(encode(xml));
    }
  });

  it.each(['<Module Name ParentModule="Root"/>', '<Module Name="Root&#0;Part"/>', '<Module Name="Root&#x110000;Part"/>'])
    ('diagnoses module graph attributes that cannot be interpreted safely', async original => {
      const { result, snapshot } = await openWithHealthySibling({ healthy: '<Module Name="Healthy" ParentModule="Healthy" Marker="healthy"/>', invalid: original });
      expectHealthyController(result);
      expect(markers(result)).toEqual(['healthy']);
      expect(result.origins.get(orderedModules(result)[0])?.path).toBe(modulePath('healthy'));
      expect(result.files.has(modulePath('invalid'))).toBe(false);
      expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'INVALID_XML', path: modulePath('invalid') }));
      expect(snapshot.readRaw(modulePath('invalid'))).toEqual(encode(original));
    });

  it.each(['Name', 'ParentModule'].flatMap(attribute =>
    ['\u0000', '\u0001', '\u0008', '\u000b', '\u000c', '\u001f', '\uFFFE', '\uFFFF', '<'].map(value => [attribute, value])))
    ('rejects invalid literal XML characters in %s while retaining the physical bytes', async (attribute, value) => {
      const original = `<Module ${attribute}="Before${value}After"/>`;
      const { result, snapshot } = await openWithHealthySibling({ healthy: '<Module Name="Healthy" ParentModule="Healthy" Marker="healthy"/>', invalid: original });
      expectHealthyController(result);
      expect(markers(result)).toEqual(['healthy']);
      expect(result.origins.get(orderedModules(result)[0])?.path).toBe(modulePath('healthy'));
      expect(result.files.has(modulePath('invalid'))).toBe(false);
      expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'INVALID_XML', path: modulePath('invalid') }));
      expect(snapshot.readRaw(modulePath('invalid'))).toEqual(encode(original));
    });

  it.each([
    ['Root&lt;Part', 'Root&#60;Part'],
    ['Root&#60;Part', 'Root&lt;Part'],
    ['Root\t\r\nPart', 'Root  Part'],
    ['Root&#9;&#10;&#13;Part', 'Root&#x9;&#xA;&#xD;Part'],
    ['Root\uD7FFPart', 'Root&#xD7FF;Part'],
    ['Root\uE000Part', 'Root&#xE000;Part'],
    ['Root\uFFFDPart', 'Root&#xFFFD;Part'],
    ['Root\u{10000}Part', 'Root&#x10000;Part'],
    ['Root\u{1F642}Part', 'Root&#x1F642;Part'],
    ['Root\u{10FFFF}Part', 'Root&#x10FFFF;Part'],
  ])('keeps allowed XML literals and escaped values distinct from malformed literal text', async (name, parent) => {
    const original = `<Module Name="${name}" ParentModule="${name}" Marker="root"/>`;
    const { result, snapshot } = await open({
      'a-child': `<Module Name="Child" ParentModule="${parent}" Marker="child"/>`,
      'z-root': original,
    });
    expect(result.available).toBe(true);
    expect(markers(result)).toEqual(['root', 'child']);
    expect(snapshot.readRaw(modulePath('z-root'))).toEqual(encode(original));
    expect(result.files.get(modulePath('z-root'))!.sourceElements).toEqual(readXml(original).data!.sourceElements);
  });

  it.each([
    ['', ''],
    [' Name=""', ' ParentModule=""'],
  ])('retains the literal unnamed dependency duplication for name %j / parent %j', async (name, parent) => {
    const { result } = await open({
      'a-named': `<Module Name="Named"${parent} Marker="named"/>`,
      'z-unnamed': `<Module${name} Marker="unnamed"/>`,
    });
    expect(result.available).toBe(true);
    expect(markers(result)).toEqual(['unnamed', 'named', 'unnamed']);
    const nodes = orderedModules(result);
    expect(result.origins.get(nodes[0])?.path).toBe(modulePath('z-unnamed'));
    expect(result.origins.get(nodes[2])?.path).toBe(modulePath('z-unnamed'));
    const grouped = members((result.controller!.grouped.Modules as XmlNode).Module);
    expect(grouped[0]).toBe(result.files.get(modulePath('z-unnamed'))!.xml.Module);
    expect(grouped[2]).toBe(result.files.get(modulePath('z-unnamed'))!.xml.Module);
  });

  it('uses the first exact-name parent among duplicate detached names', async () => {
    const { result } = await open({
      'a-child': '<Module Name="Child" ParentModule="Parent" Marker="child"/>',
      'b-first': '<Module Name="Parent" ParentModule="External" Marker="first"/>',
      'c-second': '<Module Name="Parent" ParentModule="Parent" Marker="second"/>',
    });
    expect(result.available).toBe(true);
    expect(markers(result)).toEqual(['first', 'child', 'second']);
  });

  it('leaves inline modules in place and excludes them from the detached dependency graph', async () => {
    const inline = '<Module Name="InlineChild" ParentModule="DetachedParent" Marker="inline-child"/><Module Name="InlineParent" Marker="inline-parent"/>';
    const { result } = await open({
      'a-child': '<Module Name="DetachedChild" ParentModule="InlineParent" Marker="detached-child"/>',
      'z-parent': '<Module Name="DetachedParent" ParentModule="DetachedParent" Marker="detached-parent"/>',
    }, inline);
    expect(result.available).toBe(true);
    expect(markers(result)).toEqual(['inline-child', 'inline-parent', 'detached-child', 'detached-parent']);
    expect(orderedModules(result).slice(0, 2).map(node => result.origins.get(node)?.path)).toEqual([skeletonPath, skeletonPath]);
  });

  it('preserves and sorts every wildcard root rather than filtering unfamiliar module elements', async () => {
    const { result } = await open({
      'a-child': '<Module Name="Child" ParentModule="Future" Marker="child"/>',
      'z-future': '<FutureModule Name="Future" ParentModule="Future" Marker="future"><Unfamiliar Vendor="keep"/></FutureModule>',
    });
    expect(result.available).toBe(true);
    expect(markers(result)).toEqual(['future', 'child']);
    expect((result.controller!.grouped.Modules as XmlNode).FutureModule).toBe(result.files.get(modulePath('z-future'))!.xml.FutureModule);
  });

  it('accepts a wildcard XML root whose name is safely rewritten by the shared decoder', async () => {
    const { result } = await open({
      'a-child': '<Module Name="Child" ParentModule="Future" Marker="child"/>',
      'z-future': '<toString Name="Future" ParentModule="Future" Marker="future"/>',
    });
    expect(result.available).toBe(true);
    expect(markers(result)).toEqual(['future', 'child']);
    expect((result.controller!.grouped.Modules as XmlNode).__toString).toBe(result.files.get(modulePath('z-future'))!.xml.__toString);
  });

  it('keeps cyclic modules unavailable while retaining healthy controller data and raw originals', async () => {
    const modules = { a: '<Module Name="A" ParentModule="B"/>', b: '<Module Name="B" ParentModule="A"/>' };
    const { snapshot, result } = await openWithHealthySibling(modules);
    expectHealthyController(result);
    for (const stem of ['a', 'b'] as const) {
      expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'PREVIEW_MODULE_CYCLE', path: modulePath(stem) }));
      expect(snapshot.readRaw(modulePath(stem))).toEqual(encode(modules[stem]));
    }
    expect(orderedModules(result)).toEqual([]);
  });

  it('diagnoses detached modules when the skeleton has no Modules parent', async () => {
    const { result } = await openWithHealthySibling({ a: '<Module Name="A"/>' }, '', false, true);
    expectHealthyController(result);
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'MISSING_PREVIEW_ATTACHMENT', path: modulePath('a') }));
  });
});
