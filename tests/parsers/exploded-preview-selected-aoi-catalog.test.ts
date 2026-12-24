// @vitest-environment jsdom
import { installTableLayout } from '../table-layout';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { SaxesParser } from 'saxes';
import { beforeAll, describe, expect, it } from 'vitest';
import { indexExplodedPreview, loadExplodedPreviewDeclaration, TagTable, type NormalizedDataType } from '../../src';
import { element, ownerPath, preview, root } from './selected-declaration-fixtures';
import { parseController } from '../parse-controller';

// Authored reductions of the existing schema-backed data-type-catalog-v35
// fixture compare the selected consumer with the canonical eager AOI provider.
const template = readFileSync(resolve(process.cwd(), 'tests/fixtures/l5x/data-type-catalog-v35.L5X'), 'utf8');
const originalAOI = element(template, 'AddOnInstructionDefinition', 'ValveControl');
const aoiPath = ownerPath('PhysicalValve', 'aoi');
const controllerTagPath = `${root}/Tags/Instances.xml`;
const programPath = ownerPath('PhysicalProgram');
const programTagPath = `${root}/Programs/PhysicalProgram/Tags/Instances.xml`;
const parameters = originalAOI.slice(originalAOI.indexOf('<Parameters>'), originalAOI.indexOf('</Parameters>') + '</Parameters>'.length)
  .replace(/<(Description|DefaultData)\b[\s\S]*?<\/\1>/g, '');
const definition = (members = parameters, name = 'ValveAOI') => `<AddOnInstructionDefinition Name="${name}" Class="Standard" Revision="1.0" ExecutePrescan="false" ExecutePostscan="false" ExecuteEnableInFalse="false">${members}<LocalTags><LocalTag Name="PrivateLocal" DataType="DINT"><DefaultData Format="L5K"><![CDATA[PRIVATE_DEFAULT]]></DefaultData></LocalTag></LocalTags><Routines/></AddOnInstructionDefinition>`;
const rawTag = (type = 'ValveAOI', dimensions = '2') => `<Tag Name="Instances" TagType="Base" DataType="${type}" Dimensions="${dimensions}" Constant="false" ExternalAccess="Read/Write"><Data Format="L5K"><![CDATA[[[0],[1]]]]></Data></Tag>`;
const bytes = (text: string) => Uint8Array.from(new TextEncoder().encode(text));

function metadataProjection(xml: string, selected: readonly string[]): string {
  const parser = new SaxesParser({ xmlns: false });
  const stack: { name: string; path: string; retained: boolean }[] = [];
  const collections = new Set(selected.filter(path => path.includes('/')).map(path => path.slice(0, path.lastIndexOf('/'))));
  const escape = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  let projected = '';
  parser.on('opentag', tag => {
    const parent = stack.at(-1), path = parent ? parent.path ? `${parent.path}/${tag.name}` : tag.name : '';
    // Unsupported direct collection children must remain visible to the raw
    // metadata scanner; erasing them would falsely assert a complete interface.
    const retained = !parent || selected.some(selected => selected === path || selected.startsWith(path + '/')) || collections.has(parent.path);
    stack.push({ name: tag.name, path, retained });
    if (retained) projected += `<${tag.name}${Object.entries(tag.attributes).map(([name, value]) => ` ${name}="${escape(String(value))}"`).join('')}>`;
  });
  parser.on('closetag', () => { const frame = stack.pop()!; if (frame.retained) projected += `</${frame.name}>`; });
  parser.write(xml).close();
  return projected;
}

async function indexedAOI(options: { definition?: string; extra?: Record<string, string>; program?: boolean; version?: number; type?: string } = {}) {
  const tagPath = options.program ? programTagPath : controllerTagPath;
  const input = preview({
    [aoiPath]: options.definition ?? definition(),
    [tagPath]: rawTag(options.type),
    ...(options.program ? { [programPath]: '<Program Name="ValveAOI"><Tags/><Routines/></Program>' } : {}),
    ...options.extra,
  }, `${options.version ?? 35}.01`);
  const read = input.source.readBytes, header = input.source.readXmlHeader!, project = input.source.readXmlDeclaration!;
  input.source.readBytes = async (...args) => Uint8Array.from(await read(...args));
  input.source.readXmlHeader = async (...args) => Uint8Array.from(await header(...args));
  input.source.readXmlDeclaration = async (...args) => Uint8Array.from(await project(...args));
  input.source.readXmlMetadata = async (path, selected) => bytes(metadataProjection(input.files[path], selected));
  const index = await indexExplodedPreview(input.source);
  expect(index.available).toBe(true);
  const selected = index.declarations.find(entry => entry.kind === 'tag' && entry.sourcePath === tagPath)!;
  expect(selected).toBeDefined();
  input.reads.length = 0;
  input.projections.length = 0;
  return { ...input, index, selected, tagPath };
}

function eagerCatalog(aoi = definition(), version = 35, tag = rawTag(), program = false) {
  const withAOI = template.replace(originalAOI, aoi).replace('SoftwareRevision="35.01"', `SoftwareRevision="${version}.01"`);
  const xml = program ? withAOI.replace('</Controller>', `<Programs><Program Name="ValveAOI"><Tags>${tag}</Tags><Routines/></Program></Programs></Controller>`)
    : withAOI.replace('<Tags>', `<Tags>${tag}`);
  const parsed = parseController(xml);
  expect(parsed.success).toBe(true);
  const controller = parsed.data!;
  return { controller, tag: program ? controller.programs[0].tags[0] : controller.tags.find(value => value.name === 'Instances')!,
    aoi: controller.dataTypeCatalog!.find(type => type.name === 'ValveAOI')! };
}

const catalogType = (catalog: readonly NormalizedDataType[] | undefined, name = 'ValveAOI') => catalog?.find(type => type.name === name);
const schema = (type: NormalizedDataType | undefined) => {
  if (!type) return undefined;
  const { provenance: _provenance, ...value } = type;
  return value;
};
const unavailable = (diagnostics: readonly { code: string }[]) => expect(diagnostics).toContainEqual(expect.objectContaining({ code: 'UNAVAILABLE_PREVIEW_DATATYPE_CONTEXT' }));

beforeAll(() => { (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true; installTableLayout(); });

describe('required selected AOI member catalog', () => {
  it.each([17, 33, 34, 35])('matches the existing eager AddOnDefined schema for raw tag arrays in v%i', async version => {
    const input = await indexedAOI({ version });
    const expected = eagerCatalog(definition(), version);
    const result = await loadExplodedPreviewDeclaration(input.source, input.index, input.selected);
    expect(result.model).toEqual({ kind: 'tag', value: expected.tag });
    expect(schema(catalogType(result.dataTypeCatalog))).toEqual(schema(expected.aoi));
    expect(catalogType(result.dataTypeCatalog)?.provenance).toContain(`${aoiPath}/Parameters`);
    expect(result.diagnostics).not.toContainEqual(expect.objectContaining({ code: 'UNAVAILABLE_PREVIEW_DATATYPE_CONTEXT' }));
    expect(input.index.aois[0]).toMatchObject({ name: 'ValveAOI', sourcePath: aoiPath, nameAvailable: true });
    expect(input.reads).toEqual([input.tagPath]);
    expect(input.projections).toEqual([]);
    expect(JSON.stringify(result)).not.toContain('PRIVATE_DEFAULT');
  });

  it.each(['<Parameters/>', '<Parameters><Parameter Name="Command" TagType="Base" DataType="BOOL" Usage="Input" Required="true" Visible="true"/></Parameters>'])(
    'preserves an empty or singleton indexed AOI interface without inventing members', async members => {
      const aoi = definition(members), input = await indexedAOI({ definition: aoi });
      const result = await loadExplodedPreviewDeclaration(input.source, input.index, input.selected);
      expect(schema(catalogType(result.dataTypeCatalog))).toEqual(schema(eagerCatalog(aoi).aoi));
      expect(input.reads).toEqual([input.tagPath]);
    },
  );

  it('uses the logical AOI provider independently of an equal-named program and physical filenames', async () => {
    const input = await indexedAOI({ program: true });
    const result = await loadExplodedPreviewDeclaration(input.source, input.index, input.selected);
    expect(result.ownerName).toBe('ValveAOI');
    expect(result.model).toEqual({ kind: 'tag', value: eagerCatalog(definition(), 35, rawTag(), true).tag });
    expect(schema(catalogType(result.dataTypeCatalog))).toEqual(schema(eagerCatalog().aoi));
    expect(input.reads).toEqual([programTagPath]);
  });

  it('loads required nested member types and expands the raw array through the real TagTable', async () => {
    const aoi = definition(parameters.replace('Name="Command" TagType="Base" DataType="BOOL" Usage="Input"', 'Name="Command" TagType="Base" DataType="PumpState" Usage="InOut"'));
    const udtPath = `${root}/DataTypes/PumpState.xml`;
    const input = await indexedAOI({ definition: aoi, extra: {
      [udtPath]: element(template, 'DataType', 'PumpState'),
      [`${root}/DataTypes/Unused.xml`]: '<DataType Name="Unused"><Members><Member Name="Private" DataType="DINT"/></Members></DataType>',
      [ownerPath('Unused', 'aoi')]: definition('<Parameters><Parameter Name="Hidden" DataType="DINT" Usage="Input"/></Parameters>', 'Unused'),
    } });
    const result = await loadExplodedPreviewDeclaration(input.source, input.index, input.selected);
    expect(result.model?.kind).toBe('tag');
    if (result.model?.kind !== 'tag') throw new Error('Expected selected tag');
    const tag = result.model.value;
    const container = document.createElement('div');
    document.body.append(container);
    const view = createRoot(container);
    const click = async (label: string) => {
      const button = [...container.querySelectorAll<HTMLButtonElement>('button')].find(button => button.getAttribute('aria-label') === label);
      expect(button, label).toBeDefined();
      await act(async () => button!.click());
    };
    try {
      await act(async () => view.render(createElement(TagTable, { tags: [tag], dataTypes: result.dataTypeCatalog })));
      await click('Expand Instances');
      await click('Expand Instances[0]');
      expect(container.textContent).toContain('Instances[0].Command');
      await click('Expand Instances[0].Command');
      expect(container.textContent).toContain('Instances[0].Command.Mode');
      expect(container.textContent).toContain('Instances[0].Command.History');
      expect(container.textContent).not.toContain('PrivateLocal');
      expect(schema(catalogType(result.dataTypeCatalog))).toEqual(schema(eagerCatalog(aoi).aoi));
      expect(catalogType(result.dataTypeCatalog, 'PumpState')?.members.map(member => member.name)).toEqual(['Mode', 'History']);
      expect(catalogType(result.dataTypeCatalog, 'Unused')).toBeUndefined();
      expect(input.reads).toEqual([input.tagPath, udtPath]);
      expect(input.projections).toEqual([]);
    } finally {
      await act(async () => view.unmount());
      container.remove();
    }
  });

  it('does not let unavailable unrelated AOI metadata block the required provider', async () => {
    const input = await indexedAOI({ extra: { [ownerPath('UnavailableOther', 'aoi')]: '<AddOnInstructionDefinition><Parameters><Parameter Name="Other" DataType="REAL" Usage="Input"/></Parameters></AddOnInstructionDefinition>' } });
    expect(input.index.diagnostics.length).toBeGreaterThan(0);
    const result = await loadExplodedPreviewDeclaration(input.source, input.index, input.selected);
    expect(schema(catalogType(result.dataTypeCatalog))).toEqual(schema(eagerCatalog().aoi));
    expect(input.reads).toEqual([input.tagPath]);
  });

  it.each([
    ['missing owner identity', '<AddOnInstructionDefinition><Parameters><Parameter Name="Command" DataType="BOOL" Usage="Input"/></Parameters></AddOnInstructionDefinition>'],
    ['missing parameter identity', definition('<Parameters><Parameter DataType="BOOL" Usage="Input"/></Parameters>')],
    ['missing parameter type', definition('<Parameters><Parameter Name="Command" Usage="Input"/></Parameters>')],
    ['missing required usage', definition('<Parameters><Parameter Name="Command" DataType="BOOL"/></Parameters>')],
    ['invalid usage', definition('<Parameters><Parameter Name="Command" DataType="BOOL" Usage="Unknown"/></Parameters>')],
    ['duplicate parameter identity', definition('<Parameters><Parameter Name="Command" DataType="BOOL" Usage="Input"/><Parameter Name="command" DataType="DINT" Usage="Output"/></Parameters>')],
    ['unavailable interface', definition('<Parameters><EncodedData>PRIVATE_INTERFACE</EncodedData></Parameters>')],
  ])('keeps %s diagnostic instead of constructing a false AOI member schema', async (_name, aoi) => {
    const input = await indexedAOI({ definition: aoi });
    const result = await loadExplodedPreviewDeclaration(input.source, input.index, input.selected);
    expect(result.model?.kind).toBe('tag');
    expect(catalogType(result.dataTypeCatalog)).toBeUndefined();
    unavailable(result.diagnostics);
    expect(input.reads).toEqual([input.tagPath]);
    expect(JSON.stringify(result)).not.toContain('PRIVATE_INTERFACE');
  });

  it('does not choose either case-insensitive duplicate AOI owner', async () => {
    const input = await indexedAOI({ extra: { [ownerPath('OtherPhysical', 'aoi')]: definition(parameters, 'valveaoi') } });
    const result = await loadExplodedPreviewDeclaration(input.source, input.index, input.selected);
    expect(catalogType(result.dataTypeCatalog)).toBeUndefined();
    unavailable(result.diagnostics);
    expect(input.reads).toEqual([input.tagPath]);
  });

  it('keeps an explicit UDT authoritative when an AOI has the same name', async () => {
    const path = `${root}/DataTypes/ValveAOI.xml`;
    const input = await indexedAOI({ extra: { [path]: '<DataType Name="ValveAOI" Family="NoFamily" Class="User"><Members><Member Name="Authoritative" DataType="BOOL" Dimension="0" Radix="Decimal" Hidden="false" ExternalAccess="Read/Write"/></Members></DataType>' } });
    const result = await loadExplodedPreviewDeclaration(input.source, input.index, input.selected);
    expect(catalogType(result.dataTypeCatalog)).toMatchObject({ class: 'User', members: [{ name: 'Authoritative', dataType: 'BOOL' }] });
    expect(input.reads).toEqual([input.tagPath, path]);
  });

  it('does not replace ambiguous UDT evidence with an otherwise unique AOI provider', async () => {
    const datatype = '<DataType Name="ValveAOI"><Members><Member Name="Unknown" DataType="BOOL"/></Members></DataType>';
    const input = await indexedAOI({ extra: { [`${root}/DataTypes/A.xml`]: datatype, [`${root}/DataTypes/B.xml`]: datatype } });
    const result = await loadExplodedPreviewDeclaration(input.source, input.index, input.selected);
    expect(catalogType(result.dataTypeCatalog)).toBeUndefined();
    unavailable(result.diagnostics);
    expect(input.reads).toEqual([input.tagPath]);
  });

  it('bounds AOI member array expansion and retains original source access', async () => {
    const input = await indexedAOI({ definition: definition('<Parameters><Parameter Name="Huge" TagType="Base" DataType="DINT" Dimensions="1000000000" Usage="InOut"/></Parameters>') });
    const result = await loadExplodedPreviewDeclaration(input.source, input.index, input.selected);
    expect(result.model).toBeUndefined();
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'OVERSIZED_PREVIEW_DECLARATION' }));
    expect(result.sourcePath).toBe(input.tagPath);
    expect(result.sourceElements?.find(element => element.sourcePath === result.sourceElementPath)?.attributes.Name).toBe('Instances');
  });

  it('terminates cyclic authored AOI type references without whole-owner reads', async () => {
    const input = await indexedAOI({ definition: definition('<Parameters><Parameter Name="Child" DataType="InnerAOI" Usage="InOut"/></Parameters>'), extra: {
      [ownerPath('InnerPhysical', 'aoi')]: definition('<Parameters><Parameter Name="Parent" DataType="ValveAOI" Usage="InOut"/></Parameters>', 'InnerAOI'),
    } });
    const result = await loadExplodedPreviewDeclaration(input.source, input.index, input.selected);
    expect(result.dataTypeCatalog?.map(type => type.name)).toEqual(['ValveAOI', 'InnerAOI']);
    expect(input.reads).toEqual([input.tagPath]);
  });
});
