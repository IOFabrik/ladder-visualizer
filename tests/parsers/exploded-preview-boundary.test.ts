import { describe, expect, it } from 'vitest';
import parentCases from '../fixtures/exploded-preview/parent-attachments/source-cases.json';
import { parseDocumentString } from '../../src';
import { capturePreviewSnapshot } from '../../src/parsers/exploded-preview/inventory';
import { classifyPreviewLayout } from '../../src/parsers/exploded-preview/v2/layout';
import { readController } from '../../src/parsers/exploded-preview/v2/controller';
import { buildDocument } from '../../src/parsers/l5x/build-document';

const root = 'RSLogix5000Content', skeletonPath = `${root}/${root}.xml`;
const options = 'schema_version: 2\nserialization_format: Xml\nxml_attribute_per_line: false\nomit_export_date: true\nunsafe_skip_dependency_check: false\n';
const encode = (text: string) => new TextEncoder().encode(text);
const envelope = (body: string) => `<RSLogix5000Content TargetName="Fixture" TargetType="Controller" SoftwareRevision="34.01"><Controller Name="Fixture">${body}</Controller></RSLogix5000Content>`;
async function open(files: Record<string, string>) {
  const payloads = { [skeletonPath]: envelope('<DataLogs/><Programs/>'), [`${root}/export-options.yaml`]: options, ...files };
  const snapshot = await capturePreviewSnapshot({ entries: Object.entries(payloads).map(([path, text]) => ({ path, sizeBytes: encode(text).byteLength })), readBytes: async path => encode(payloads[path]) });
  return { snapshot, result: readController(snapshot, classifyPreviewLayout(snapshot)) };
}

describe('additional root audit: preview XML well-formedness', () => {
  it.each([
    ['attribute control', '<Vendor Keep="\u0001"/>'], ['attribute noncharacter', '<Vendor Keep="\uFFFF"/>'],
    ['attribute literal less-than', '<Vendor Keep="<"/>'], ['attribute zero reference', '<Vendor Keep="&#0;"/>'],
    ['attribute unknown entity', '<Vendor Keep="&unknown;"/>'], ['boolean attribute', '<Vendor Keep/>'],
    ['text control', '<Vendor>\u0001</Vendor>'], ['text noncharacter', '<Vendor>\uFFFF</Vendor>'], ['text zero reference', '<Vendor>&#0;</Vendor>'],
  ])('rejects native-invalid %s at its original path', async (_label, xml) => {
    const path = `${root}/DataLogs/vendor.xml`, { result, snapshot } = await open({
      [skeletonPath]: envelope('<DataLogs/><Programs/><Tags><Tag Name="Healthy"/></Tags>'), [path]: xml,
    });
    expect(result.available).toBe(true);
    expect(result.controller!.grouped.Tags).toEqual({ Tag: { '@_Name': 'Healthy' } });
    const tags = result.controller!.ordered.find(node => 'Tags' in node)!.Tags as Array<Record<string, unknown>>;
    expect(result.origins.get(tags[0])?.path).toBe(skeletonPath);
    expect(result.files.has(path)).toBe(false);
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'INVALID_XML', path }));
    expect(snapshot.readRaw(path)).toEqual(encode(xml));
  });

  it.each([
    '<Vendor Keep="yes"/>', '<Vendor Keep="&lt;"/>', '<Vendor Keep="&amp;#0;"/>', '<Vendor Keep="a\tb"/>',
    '<Vendor><![CDATA[&unknown; < a]]></Vendor>', '<!-- &unknown; < --><Vendor><?vendor &unknown; < ?></Vendor>',
    '<Vendor>\u{10FFFF}</Vendor>', '<Vendor>' + 'x'.repeat(8183) + '😀</Vendor>',
  ])('accepts native-valid content and preserves exact bytes', async xml => {
    const path = `${root}/DataLogs/vendor.xml`, { result, snapshot } = await open({ [path]: xml });
    expect(result.available).toBe(true);
    expect(snapshot.readRaw(path)).toEqual(encode(xml));
  });
});

describe('additional root audit: no-op attachment preserves source fragments', () => {
  it('preserves the existing public failure for a primitive empty Controller', async () => {
    const native = '<RSLogix5000Content TargetName="Fixture" TargetType="Controller"><Controller/></RSLogix5000Content>';
    const { result, snapshot } = await open({ [skeletonPath]: native });
    const expected = parseDocumentString(native, 'l5x');
    const actual = buildDocument(result.decoded!);
    expect(actual.success).toBe(expected.success);
    expect(actual.status).toBe(expected.status);
    expect(actual.errors?.map(error => error.code)).toEqual(expected.errors?.map(error => error.code));
    expect(snapshot.readRaw(skeletonPath)).toEqual(encode(native));
  });

  it.each(['controller', 'program-tags', 'program-routines'])('diagnoses a real child without a parent in a primitive %s owner', async scope => {
    const descriptor = `${root}/Programs/P/P.xml`;
    const child = scope === 'controller' ? `${root}/Tags/Flag.xml`
      : `${root}/Programs/P/${scope === 'program-tags' ? 'Tags/Flag.xml' : 'Routines/Logic.xml'}`;
    const skeleton = scope === 'controller'
      ? '<RSLogix5000Content TargetName="Fixture" TargetType="Controller"><Controller/></RSLogix5000Content>' : envelope('<Programs/>');
    const { result, snapshot } = await open({ [skeletonPath]: skeleton,
      ...(scope === 'controller' ? {} : { [descriptor]: '<FutureOwner/>' }), [child]: '<Future/>' });
    expect(result.available).toBe(true);
    if (scope === 'controller') {
      // The low-level attachment reader retains the primitive root, while the
      // public normalized-document contract still rejects this invalid root.
      expect(buildDocument(result.decoded!).success).toBe(false);
    } else {
      expect(result.controller!.grouped['@_Name']).toBe('Fixture');
      expect(result.files.get(skeletonPath)!.sourceElements.some(element => element.name === 'Controller')).toBe(true);
    }
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'MISSING_PREVIEW_ATTACHMENT', path: child }));
    expect(result.files.has(child)).toBe(false);
    expect(snapshot.readRaw(child)).toEqual(encode('<Future/>'));
    if (scope !== 'controller') expect(result.files.get(descriptor)!.xml.FutureOwner).toBe('');
  });

  it.each([
    { label: 'all empty controller collections', body: '<DataTypes/><Modules/><AddOnInstructionDefinitions/><AlarmDefinitions/><Tags/><Programs/><Tasks/><Trends/><DataLogs/>' },
    { label: 'empty Programs only', body: '<Programs/>' },
    { label: 'program Tags/Routines', body: '<Programs/>', descriptor: '<Program Name="P"><Tags/><Routines/></Program>' },
    { label: 'primitive wildcard owner', body: '<Programs/>', descriptor: '<FutureOwner/>' },
  ])('matches complete native logical coverage for $label', async test => {
    const descriptor = `${root}/Programs/P/P.xml`;
    const { result } = await open({ [skeletonPath]: envelope(test.body), ...(test.descriptor ? { [descriptor]: test.descriptor } : {}) });
    expect(result.available).toBe(true);
    const actual = buildDocument(result.decoded!);
    const native = envelope(test.descriptor ? test.body.replace('<Programs/>', `<Programs>${test.descriptor}</Programs>`) : test.body);
    const expected = parseDocumentString(native, 'l5x');
    expect(actual.success).toBe(true); expect(expected.success).toBe(true);
    const { sourceElements: physical, ...document } = actual.data!;
    const { sourceElements: nativePhysical, ...nativeDocument } = expected.data!;
    expect(physical).toBeDefined(); expect(nativePhysical).toBeDefined();
    expect(document).toEqual(nativeDocument);
    expect(actual.status).toBe(expected.status);
    expect(actual.warnings).toEqual(expected.warnings);
  });
});

describe('additional root audit: native parent XPath namespaces', () => {
  it.each(parentCases)('matches actual native consumed-input evidence for $id', async test => {
    const { result, snapshot } = await open(test.files);
    const project = Object.keys(test.files).find(path => test.scope === 'program-tags'
      ? path.endsWith('/Tags/Detached.xml') : path !== skeletonPath && !path.endsWith('.yaml'))!;
    const expected = test.nativeConsumed === 1 && !test.ambiguous;
    expect(result.files.has(project)).toBe(expected);
    const invalidControllerNamespace = [
      'controller-tags-inherited-namespace', 'controller-tags-inherited-empty-reset',
      'controller-tags-root-inherited-namespace', 'controller-tags-root-collection-empty-reset-only',
      'controller-programs-inherited-namespace', 'controller-programs-inherited-empty-reset',
      'controller-programs-root-inherited-namespace', 'controller-programs-root-collection-empty-reset-only',
    ].includes(test.id);
    expect(result.available).toBe(!invalidControllerNamespace);
    if (!invalidControllerNamespace) {
      expect(result.controller!.grouped['@_Name']).toBe('Fixture');
      expect(result.files.get(skeletonPath)!.sourceElements.some(element => element.name === 'Controller')).toBe(true);
    } else {
      expect(result.controller).toBeUndefined();
      expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'INVALID_PREVIEW_SKELETON', path: skeletonPath }));
    }
    if (!expected) expect(result.diagnostics).toContainEqual(expect.objectContaining({ path: project }));
    for (const [path, xml] of Object.entries(test.files)) expect(snapshot.readRaw(path)).toEqual(encode(xml));
    if (test.id.includes('mixed-')) {
      // The unfamiliar namespace sibling remains in the original ordered tree.
      expect(JSON.stringify(result.decoded!.ordered)).toContain('UnknownMarker');
    }
  });
});
