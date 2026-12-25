import { expectNoTypedChanges } from '../diff/expect-records';
// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseDocumentString } from '../../src/parsers';
import { findSourceElement } from '../../src/source-elements';
import { diffAttributes, diffDocuments } from '../../src/diff';
import type { PlcDocument, PlcSourceElement } from '../../src/types';

const envelope = (body: string) => `<?xml version="1.0"?><RSLogix5000Content SchemaRevision="1.0" SoftwareRevision="34.01" TargetType="Controller" TargetName="Test"><Controller Name="Test">${body}</Controller></RSLogix5000Content>`;
const controllerPath = '/RSLogix5000Content/Controller[1]';

// Independent DOM traversal checks every exported element and attribute, including
// fields the normalized model does not know. The XML reader of the library is not used.
function domElements(source: string): PlcSourceElement[] {
  const xml = new DOMParser().parseFromString(source, 'application/xml');
  expect(xml.querySelector('parsererror')).toBeNull();
  const result: PlcSourceElement[] = [];
  function visit(node: Element, path: string, parentPath?: string) {
    result.push({ sourcePath: path, ...(parentPath ? { parentPath } : {}), name: node.tagName,
      attributes: Object.fromEntries([...node.attributes].map(attribute => [attribute.name, attribute.value])) });
    const counts = new Map<string, number>();
    for (const child of node.children) {
      const occurrence = (counts.get(child.tagName) ?? 0) + 1;
      counts.set(child.tagName, occurrence);
      visit(child, `${path}/${child.tagName}[${occurrence}]`, path);
    }
  }
  visit(xml.documentElement, `/${xml.documentElement.tagName}`);
  return result;
}

describe('source attributes for every L5X element', () => {
  it('resolves unmapped declarations within their original owner and rejects copies and ambiguous names', () => {
    const parameter = '<Parameter Name="Shared" DataType="DINT" Usage="Input" />';
    const source = envelope(`<Programs><Program Name="One"><Parameters>${parameter}</Parameters></Program>
      <Program Name="Two"><Parameters>${parameter}</Parameters></Program></Programs>`);
    const parsed = parseDocumentString(source, 'l5x').data!;
    parsed.mappings = [];
    const programs = parsed.resources.find(resource => resource.kind === 'controller')!.data.programs;
    for (const [index, program] of programs.entries()) {
      expect(findSourceElement(parsed, program.parameters![0])?.sourcePath).toBe(`${controllerPath}/Programs[1]/Program[${index + 1}]/Parameters[1]/Parameter[1]`);
      expect(findSourceElement(parsed, { ...program.parameters![0] })).toBeUndefined();
    }
    const duplicate = parseDocumentString(source.replace(parameter, parameter + parameter), 'l5x').data!;
    duplicate.mappings = [];
    const owner = duplicate.resources.find(resource => resource.kind === 'controller')!.data.programs[0];
    expect(findSourceElement(duplicate, owner.parameters![0])).toBeUndefined();
    expect(findSourceElement(duplicate, programs[1].parameters![0])).toBeUndefined();
  });

  it.each([
    '../../examples/ACDTestsWithAOI.L5X',
    '../fixtures/l5x/controller-configuration-v34.L5X',
    '../fixtures/l5x/task-scheduling-v35.L5X',
    '../fixtures/l5x/program-parameters-v35.L5X',
    '../fixtures/l5x/configuration/motion-message-v34.L5X',
    '../fixtures/l5x/encoded-aoi-v35.L5X',
  ])('matches independent XML inspection of %s and aligns resource paths', path => {
    const source = readFileSync(join(__dirname, path), 'utf8');
    const result = parseDocumentString(source, 'l5x');
    expect(result.success).toBe(true);
    expect(result.data!.sourceElements).toEqual(domElements(source));
    const paths = new Set(result.data!.sourceElements!.map(element => element.sourcePath));
    for (const resource of result.data!.resources) {
      expect(paths.has(resource.sourcePath)).toBe(true);
      expect(findSourceElement(result.data!, resource.data)?.sourcePath).toBe(resource.sourcePath);
    }
  });

  it('retains arbitrary headers and exact strings without turning raw content into typed support', () => {
    const source = envelope(`<Tasks><Task Name="Slow" Type="PERIODIC" Rate="010.0" Future="9007199254740993" Empty="" /></Tasks>
      <FutureContainer xmlns:v="urn:future" Whitespace="  A  B  " Escaped="&lt;NA&gt; &amp; &quot;x&quot;" __proto__="vendor">
        <v:Entry v:New="0001"/><Empty/><v:Entry v:New="0002">text</v:Entry>
        <Payload><![CDATA[<NotAnElement Attribute="1"/>]]></Payload>
      </FutureContainer>`);
    const result = parseDocumentString(source, 'l5x');
    expect(result).toMatchObject({ success: true, status: 'partial' });
    expect(result.data!.sourceElements).toEqual(domElements(source));
    const elements = result.data!.sourceElements!;
    expect(elements.find(element => element.name === 'Task')!.attributes).toEqual({
      Name: 'Slow', Type: 'PERIODIC', Rate: '010.0', Future: '9007199254740993', Empty: '',
    });
    expect(elements.find(element => element.name === 'FutureContainer')!.attributes).toMatchObject({
      Whitespace: '  A  B  ', Escaped: '<NA> & "x"', ['__proto__']: 'vendor',
    });
    expect(elements.filter(element => element.name === 'v:Entry').map(element => element.sourcePath)).toEqual([
      `${controllerPath}/FutureContainer[1]/v:Entry[1]`, `${controllerPath}/FutureContainer[1]/v:Entry[2]`,
    ]);
    expect(elements.find(element => element.name === 'Empty')!.attributes).toEqual({});
    expect(elements.some(element => element.name === 'NotAnElement' || element.name.startsWith('?'))).toBe(false);
    const controller = result.data!.resources.find(resource => resource.kind === 'controller')!;
    expect(controller.data.tasks[0].rate).toBe(10);
    expect(findSourceElement(result.data!, controller.data.tasks[0])?.attributes.Rate).toBe('010.0');
    expect(findSourceElement(result.data!, { ...controller.data.tasks[0] })).toBeUndefined();
    expect(findSourceElement(undefined, controller.data)).toBeUndefined();
    expect(result.data!.mappings).toContainEqual({ resourceId: controller.id, field: 'tasks.0.name',
      sourcePath: `${controllerPath}/Tasks[1]/Task[1]/@Name` });
    expect(result.data!.fragments.some(fragment => fragment.path.includes('FutureContainer'))).toBe(true);
    expect(Object.getOwnPropertySymbols(elements.find(element => element.name === 'Task')!.attributes)).toEqual([]);
  });

  it('indexes controller-only exports without manufacturing optional/default attributes', () => {
    const result = parseDocumentString(envelope(''), 'l5x');
    expect(result.status).toBe('complete');
    expect(result.data!.sourceElements).toHaveLength(2);
    expect(result.data!.sourceElements![1].attributes).toEqual({ Name: 'Test' });
  });

  it('compares headers after scoped entity matching even when occurrences move', () => {
    const program = (name: string, value: string) => `<Program Name="${name}"><Routines><Routine Name="Same" Type="RLL" Future="${value}"><RLLContent/></Routine></Routines></Program>`;
    const oldSource = envelope(`<Programs>${program('A', 'old')}${program('B', 'keep')}</Programs>`);
    const newSource = envelope(`<Programs>${program('B', 'keep')}${program('A', 'new')}</Programs>`);
    const comparison = diffDocuments({ state: 'present', source: oldSource }, { state: 'present', source: newSource });
    expect(comparison.oldRevision.state).toBe('present');
    expect(comparison.newRevision.state).toBe('present');
    if (comparison.oldRevision.state !== 'present' || comparison.newRevision.state !== 'present') throw new Error('Missing revisions');
    const oldDoc = comparison.oldRevision.parseResult.data!;
    const newDoc = comparison.newRevision.parseResult.data!;
    const resource = (doc: PlcDocument, programName: string) => {
      const owner = doc.resources.find(item => item.kind === 'program' && item.data.name === programName)!;
      return doc.resources.find(item => item.kind === 'routine' && item.ownerId === owner.id)!;
    };
    const attributes = (doc: PlcDocument, path: string) => doc.sourceElements!.find(element => element.sourcePath === path)!.attributes;
    for (const name of ['A', 'B']) {
      const oldPath = resource(oldDoc, name).sourcePath;
      const newPath = resource(newDoc, name).sourcePath;
      expect(oldPath).not.toBe(newPath);
      const changed = diffAttributes(attributes(oldDoc, oldPath), attributes(newDoc, newPath)).filter(row => row.kind !== 'unchanged');
      expect(changed).toEqual(name === 'A' ? [{ name: 'Future', kind: 'modified', oldValue: 'old', newValue: 'new' }] : []);
    }
    // Source-only fields stay visible without inventing normalized change records.
    expect(comparison.source.status).toBe('different');
    expectNoTypedChanges(comparison.typed!);
  });
});
