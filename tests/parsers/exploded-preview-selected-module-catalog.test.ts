// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { installTableLayout } from '../table-layout';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { beforeAll, describe, expect, it } from 'vitest';
import { indexExplodedPreview, loadExplodedPreviewDeclaration, TagTable, type NormalizedDataType } from '../../src';
import { element, preview, root } from './selected-declaration-fixtures';
import { parseController } from '../parse-controller';

const template = readFileSync(resolve(process.cwd(), 'tests/fixtures/l5x/data-type-catalog-v35.L5X'), 'utf8');
const moduleType = 'AB:1756_SOE_FIFO:I:0';
const modulePath = `${root}/Modules/PhysicalSOE.xml`;
const secondPath = `${root}/Modules/PhysicalZOther.xml`;
const unrelatedPath = `${root}/Modules/Unrelated.xml`;
const tagPath = `${root}/Tags/Buffer.xml`;
const originalModule = element(template, 'Module', 'SOE');
const privatePayload = 'PRIVATE_MODULE_VALUE'.repeat(20000);
const largeModule = originalModule.replace('<Communications>', `<Communications><ConfigTag><Data Format="L5K"><![CDATA[${privatePayload}]]></Data></ConfigTag>`);
const rawTag = `<Tag Name="Buffer" TagType="Base" DataType="${moduleType}" Dimensions="2"><Data Format="L5K"><![CDATA[[[0],[1]]]]></Data></Tag>`;
const encode = (text: string) => Uint8Array.from(new TextEncoder().encode(text));
const schema = (type: NormalizedDataType | undefined) => {
  if (!type) return undefined;
  const { provenance: _provenance, ...value } = type;
  return value;
};
const selectedType = (types: readonly NormalizedDataType[] | undefined) => types?.find(type => type.name === moduleType);
const unavailable = (diagnostics: readonly { code: string }[]) => expect(diagnostics).toContainEqual(expect.objectContaining({ code: 'UNAVAILABLE_PREVIEW_DATATYPE_CONTEXT' }));

async function indexedModule(extra: Record<string, string> = {}) {
  const input = preview({
    [tagPath]: rawTag, [modulePath]: largeModule,
    [unrelatedPath]: originalModule.replace('Name="SOE"', 'Name="Unrelated"').replaceAll(moduleType, 'AB:Unrelated:I:0'),
    ...extra,
  });
  const read = input.source.readBytes, header = input.source.readXmlHeader!;
  const schemas: { path: string; maxBytes: number; returnedBytes: number }[] = [];
  input.source.readBytes = async (path, range) => {
    if (path.includes('/Modules/')) throw new Error('Module values must not be transferred to read a member schema.');
    return Uint8Array.from(await read(path, range));
  };
  input.source.readXmlHeader = async (...args) => Uint8Array.from(await header(...args));
  input.source.readXmlMetadata = async path => {
    const xml = input.files[path];
    const opening = xml.match(/^<[^>]+>/)![0];
    const tags = [...xml.matchAll(/<(InputTag|OutputTag)\b[^>]*>/g)]
      .map(match => match[0].endsWith('/>') ? match[0] : `${match[0]}</${match[1]}>`).join('');
    return encode(`${opening}<Communications><Connections><Connection Name="Input">${tags}</Connection></Connections></Communications></Module>`);
  };
  input.source.readXmlSchema = async (path, maxBytes) => {
    const projected = encode(input.files[path].replace(/<Data Format="L5K">[\s\S]*?<\/Data>/g, '').replace(/\s(?:Value|ForceValue)="[^"]*"/g, ''));
    expect(maxBytes).toBe(256 * 1024);
    expect(projected.length).toBeLessThan(4096);
    schemas.push({ path, maxBytes, returnedBytes: projected.length });
    return projected;
  };
  const index = await indexExplodedPreview(input.source);
  expect(index.available).toBe(true);
  const selected = index.declarations.find(entry => entry.sourcePath === tagPath)!;
  expect(selected).toBeDefined();
  input.reads.length = 0;
  return { ...input, index, selected, schemas };
}

beforeAll(() => { (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true; installTableLayout(); });

describe('required selected module-defined member catalog', () => {
  const goodType = 'AB:Good:I:0', badType = 'AB:Bad:I:0';
  const moduleWithType = (name: string, type: string, outputType?: string) => `<Module Name="${name}"><Communications><Connections><Connection Name="Input"><InputTag DataType="${type}"><Data Format="Decorated"><Structure DataType="${type}"><DataValueMember Name="Count" DataType="DINT" Value="1"/></Structure></Data></InputTag>${outputType ? `<OutputTag DataType="${outputType}"/>` : ''}</Connection></Connections></Communications></Module>`;
  const independentModules = (sharedOutput = false) => indexedModule({
    [tagPath]: '<Tag Name="Buffer" TagType="Base" DataType="Pair"><Data Format="L5K"><![CDATA[[[1],[2]]]]></Data></Tag>',
    [`${root}/DataTypes/Pair.xml`]: `<DataType Name="Pair"><Members><Member Name="Good" DataType="${goodType}"/><Member Name="Bad" DataType="${badType}"/></Members></DataType>`,
    [modulePath]: moduleWithType('Good', goodType),
    [secondPath]: moduleWithType('Bad', badType, sharedOutput ? goodType : undefined),
  });

  it.each([true, false])('resolves nested module types regardless of member order (nested first: %s)', async nestedFirst => {
    const nestedType = 'AB:Nested:0', rootType = 'AB:Root:I:0';
    const members = [
      `<Member Name="Nested" DataType="${nestedType}"/>`,
      `<Member Name="Root" DataType="${rootType}"/>`,
    ];
    const input = await indexedModule({
      [tagPath]: '<Tag Name="Buffer" TagType="Base" DataType="Pair"><Data Format="L5K"><![CDATA[[[1],[[2]]]]]></Data></Tag>',
      [`${root}/DataTypes/Pair.xml`]: `<DataType Name="Pair"><Members>${(nestedFirst ? members : members.reverse()).join('')}</Members></DataType>`,
      [modulePath]: `<Module Name="Owner"><Communications><Connections><Connection Name="Input"><InputTag DataType="${rootType}"><Data Format="Decorated"><Structure DataType="${rootType}"><StructureMember Name="Nested" DataType="${nestedType}"><DataValueMember Name="Count" DataType="DINT" Value="1"/></StructureMember></Structure></Data></InputTag></Connection></Connections></Communications></Module>`,
    });
    const result = await loadExplodedPreviewDeclaration(input.source, input.index, input.selected);
    expect(result.model?.kind).toBe('tag');
    expect(result.dataTypeCatalog?.find(type => type.name === nestedType)?.members).toEqual([
      expect.objectContaining({ name: 'Count', dataType: 'DINT' }),
    ]);
    expect(result.dataTypeCatalog?.map(type => type.name).sort()).toEqual([nestedType, rootType, 'DINT', 'Pair'].sort());
    expect(result.diagnostics).toEqual([]);
    expect(input.schemas.map(request => request.path)).toEqual([modulePath]);
    expect(input.reads).toEqual([tagPath, `${root}/DataTypes/Pair.xml`]);
  });

  it.each(['Good', 'Bad'])('preserves an independent member schema when the %s provider fails', async failed => {
    const input = await independentModules();
    const readSchema = input.source.readXmlSchema!;
    input.source.readXmlSchema = async (path, limit) => {
      if (path === (failed === 'Good' ? modulePath : secondPath)) throw new Error('Captured schema unavailable');
      return readSchema(path, limit);
    };
    const result = await loadExplodedPreviewDeclaration(input.source, input.index, input.selected);
    expect(result.model).toMatchObject({ kind: 'tag', value: { name: 'Buffer', dataType: 'Pair' } });
    const availableType = failed === 'Good' ? badType : goodType;
    expect(result.dataTypeCatalog?.find(type => type.name === availableType)?.members).toEqual([
      expect.objectContaining({ name: 'Count', dataType: 'DINT' }),
    ]);
    expect(result.dataTypeCatalog?.some(type => type.name === (failed === 'Good' ? goodType : badType))).toBe(false);
    expect(result.diagnostics.filter(item => item.code === 'UNAVAILABLE_PREVIEW_DATATYPE_CONTEXT')).toEqual([
      expect.objectContaining({ message: expect.stringContaining(failed === 'Good' ? goodType : badType) }),
    ]);
    expect(input.reads).toEqual([tagPath, `${root}/DataTypes/Pair.xml`]);
  });

  it.each([['1.0" encoding="utf-8', true], ['1.0" encoding="UTF-16', false], ['1.1', false]])('reads a module schema declared as version="%s": %s', async (declaration, readable) => {
    const input = await independentModules();
    const readSchema = input.source.readXmlSchema!;
    input.source.readXmlSchema = async (path, limit) => {
      const bytes = await readSchema(path, limit);
      return path === modulePath ? encode(`<?xml version="${declaration}"?>${new TextDecoder().decode(bytes)}`) : bytes;
    };
    const result = await loadExplodedPreviewDeclaration(input.source, input.index, input.selected);
    expect(!!result.dataTypeCatalog?.some(type => type.name === goodType)).toBe(readable);
    expect(result.dataTypeCatalog?.some(type => type.name === badType)).toBe(true);
    if (!readable) unavailable(result.diagnostics);
  });

  it('keeps every matching root type unavailable when a multi-type provider fails', async () => {
    const input = await independentModules(true);
    const readSchema = input.source.readXmlSchema!;
    input.source.readXmlSchema = async (path, limit) => {
      if (path === secondPath) throw new Error('Captured schema unavailable');
      return readSchema(path, limit);
    };
    const result = await loadExplodedPreviewDeclaration(input.source, input.index, input.selected);
    expect(result.model?.kind).toBe('tag');
    expect(result.dataTypeCatalog?.some(type => type.name === goodType || type.name === badType)).toBe(false);
    unavailable(result.diagnostics);
  });

  it('matches eager module schema while transferring only the required bounded schema', async () => {
    const input = await indexedModule();
    const eager = parseController(template.replace('<Tags>', `<Tags>${rawTag}`));
    expect(eager.success).toBe(true);
    const result = await loadExplodedPreviewDeclaration(input.source, input.index, input.selected);
    expect(result.model).toEqual({ kind: 'tag', value: eager.data!.tags.find(tag => tag.name === 'Buffer') });
    expect(schema(selectedType(result.dataTypeCatalog))).toEqual(schema(selectedType(eager.data!.dataTypeCatalog)));
    expect(result.diagnostics).not.toContainEqual(expect.objectContaining({ code: 'UNAVAILABLE_PREVIEW_DATATYPE_CONTEXT' }));
    expect(input.schemas.map(request => request.path)).toEqual([modulePath]);
    expect(input.reads).toEqual([tagPath]);
    expect(JSON.stringify(result)).not.toMatch(/PRIVATE_MODULE_VALUE|Unrelated/);
    expect(input.source.entries.find(entry => entry.path === modulePath)!.sizeBytes).toBeGreaterThan(256 * 1024);
  });

  it('expands raw module-type array instances using the real TagTable', async () => {
    const input = await indexedModule();
    const result = await loadExplodedPreviewDeclaration(input.source, input.index, input.selected);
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
      await click('Expand Buffer');
      await click('Expand Buffer[0]');
      expect(container.textContent).toContain('Buffer[0].Fault');
      await click('Expand Buffer[0].CSTTimestamp');
      expect(container.textContent).toContain('Buffer[0].CSTTimestamp[1]');
      expect(container.textContent).toContain('Buffer[0].EventData');
      expect(input.reads).toEqual([tagPath]);
      expect(input.schemas.map(request => request.path)).toEqual([modulePath]);
    } finally {
      await act(async () => view.unmount());
      container.remove();
    }
  });

  it.each(['read failure', 'mismatched owner'])('does not borrow a partial schema after a required provider %s', async failure => {
    const input = await indexedModule({ [secondPath]: originalModule.replace('Name="SOE"', 'Name="OtherSOE"') });
    const project = input.source.readXmlSchema!;
    input.source.readXmlSchema = async (path, maxBytes) => {
      const bytes = await project(path, maxBytes);
      if (path !== secondPath) return bytes;
      if (failure === 'read failure') throw new Error('Captured module schema is unavailable.');
      return encode(new TextDecoder().decode(bytes).replace('Name="OtherSOE"', 'Name="WrongOwner"'));
    };
    const result = await loadExplodedPreviewDeclaration(input.source, input.index, input.selected);
    expect(result.model?.kind).toBe('tag');
    expect(selectedType(result.dataTypeCatalog)).toBeUndefined();
    unavailable(result.diagnostics);
    expect(input.schemas.map(request => request.path)).toEqual([modulePath, secondPath]);
    expect(input.reads).toEqual([tagPath]);
  });

  it('keeps incompatible matching provider schemas unavailable instead of choosing one', async () => {
    const conflicting = originalModule.replace('Name="SOE"', 'Name="OtherSOE"').replace('Name="Fault" DataType="DINT"', 'Name="Fault" DataType="REAL"');
    const input = await indexedModule({ [secondPath]: conflicting });
    const result = await loadExplodedPreviewDeclaration(input.source, input.index, input.selected);
    expect(selectedType(result.dataTypeCatalog)).toBeUndefined();
    unavailable(result.diagnostics);
    expect(input.schemas.map(request => request.path)).toEqual([modulePath, secondPath]);
    expect(input.reads).toEqual([tagPath]);
  });
});
