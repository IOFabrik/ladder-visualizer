import { expectNoTypedChanges } from './expect-records';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { diffDocuments, parseDocumentString } from '../../src';
import { diffParsedDocuments } from '../../src/diff/diffParsedDocuments';

const native = (id: string) => readFileSync(new URL(`../fixtures/protected-content/${id}.L5X`, import.meta.url), 'utf8');
const compare = (previous: string, current: string) => diffDocuments({ state: 'present', source: previous }, { state: 'present', source: current });
const decodedRoutine = '<Routine Name="Protected" Type="RLL"><RLLContent><Rung Number="0" Type="N"><Text><![CDATA[NOP();]]></Text></Rung></RLLContent></Routine>';

describe('identity of protected content', () => {
  it.each([false, true])('reports a protected routine and its readable counterpart as unavailable, not as a change: reverse=%s', reverse => {
    const hidden = native('opaque-identity-values'), readable = native('decoded-opaque-identity');
    const result = reverse ? compare(readable, hidden) : compare(hidden, readable);
    expectNoTypedChanges(result.typed!);
    expect(result.typed!.programs).toEqual([]);
    expect(result.typed!.aois).toEqual([]);
    expect(result.coverage.limits).toContainEqual(expect.objectContaining({ code: 'UNAVAILABLE_RESOURCE_CONTENT', revision: reverse ? 'current' : 'previous',
      message: 'Decoded comparison is unavailable for encoded Routine Protected. Use Raw to inspect the payload.' }));
  });

  it.each([
    ['Program', 'programs', false], ['Program', 'programs', true],
    ['AddOnInstructionDefinition', 'aois', false], ['AddOnInstructionDefinition', 'aois', true],
  ] as const)('reports a protected %s and its readable counterpart as unavailable, and keeps its neighbour: %s, reverse=%s', (element, collection, reverse) => {
    const body = element === 'Program' ? '<Tags/><Routines/>' : '<Parameters/><LocalTags/><Routines/>';
    const project = (items: string) => `<RSLogix5000Content SchemaRevision="1.0" SoftwareRevision="34.01" TargetType="Controller" TargetName="C"><Controller Name="C"><${element}s>${items}</${element}s></Controller></RSLogix5000Content>`;
    const hidden = project(`<EncodedData Name="Protected" EncodedType="${element}" EncryptionConfig="7">opaque</EncodedData>`);
    const readable = project(`<${element} Name="Protected">${body}</${element}><${element} Name="Neighbour">${body}</${element}>`);
    const result = reverse ? compare(readable, hidden) : compare(hidden, readable);
    expect(result.typed![collection]).toMatchObject([{ name: 'Neighbour', kind: reverse ? 'removed' : 'added' }]);
    expect(result.coverage.limits).toContainEqual(expect.objectContaining({ code: 'UNAVAILABLE_RESOURCE_CONTENT', revision: reverse ? 'current' : 'previous' }));
  });

  it.each(['opaque-target-name-use', 'opaque-target-name-type-use'])('selects the protected export target of %s', id => {
    const parsed = parseDocumentString(native(id), 'l5x');
    expect(parsed.success).toBe(true);
    const target = parsed.data!.targetIds[0];
    expect(target).toContain('/AddOnInstructionDefinitions[1]/AddOnInstructionDefinition[2]/Routines[1]/EncodedData[1]');
    expect(parsed.data!.sourceElements!.find(header => header.sourcePath === target))
      .toMatchObject({ name: 'EncodedData', attributes: { Name: 'Protected', EncodedType: 'Routine', Use: 'Target' } });
    const result = compare(native(id), native(id));
    expect(result.typed).toBeUndefined();
    expect(result.coverage.limits).toContainEqual(expect.objectContaining({ code: 'OPAQUE_EXPORT_TARGET' }));
  });

  it.each([false, true])('keeps routine changes with another name or another owner: reverse=%s', reverse => {
    const previous = native('opaque-identity-values');
    // The two empty collections belong to the AOI InlineAoi and the program InlineP.
    const current = native('decoded-opaque-identity').replace('<Routine Name="Protected"', '<Routine Name="Different"')
      .replaceAll('<Routines />', `<Routines>${decodedRoutine}</Routines>`);
    const { typed } = reverse ? compare(current, previous) : compare(previous, current);
    const kind = reverse ? 'removed' : 'added';
    expect(typed!.programs).toMatchObject([{ name: 'InlineP', routineDiffs: [{ name: 'Protected', kind }] }]);
    expect(typed!.aois).toHaveLength(2);
    expect(typed!.aois).toEqual(expect.arrayContaining([
      expect.objectContaining({ name: 'InlineAoi', routineDiffs: [expect.objectContaining({ name: 'Protected', kind })] }),
      expect.objectContaining({ name: 'OpaqueOwner', routineDiffs: [expect.objectContaining({ name: 'Different', kind })] }),
    ]));
  });

  it.each(['absent', 'undefined', 'null', 'empty', 'unrelated header'])('keeps captured-attribute fallback for legacy/synthetic %s headers', mode => {
    const oldResult = parseDocumentString(native('opaque-identity-values'), 'l5x');
    const newResult = parseDocumentString(native('decoded-opaque-identity'), 'l5x');
    if (mode === 'absent') delete oldResult.data!.sourceElements;
    if (mode === 'undefined') oldResult.data!.sourceElements = undefined;
    if (mode === 'null') (oldResult.data as any).sourceElements = null;
    if (mode === 'empty') oldResult.data!.sourceElements = [];
    if (mode === 'unrelated header') for (const header of oldResult.data!.sourceElements!) if (header.name === 'EncodedData') header.name = 'Future';
    for (const [previous, current] of [[oldResult, newResult], [newResult, oldResult]]) {
      const comparison = diffParsedDocuments({ state: 'present', parseResult: previous }, { state: 'present', parseResult: current });
      expectNoTypedChanges(comparison.typed!);
      expect(comparison.typed!.aois).toEqual([]);
      expect(comparison.coverage.limits).toContainEqual(expect.objectContaining({ code: 'UNAVAILABLE_RESOURCE_CONTENT',
        message: 'Decoded comparison is unavailable for encoded Routine Protected. Use Raw to inspect the payload.' }));
    }
  });

  it.each(['missing name', 'missing type'])('uses the entire authoritative logical dictionary with %s', mode => {
    const oldResult = parseDocumentString(native('opaque-identity-values'), 'l5x');
    const newResult = parseDocumentString(native('decoded-opaque-identity'), 'l5x');
    const encoded = oldResult.data!.encodedData.find(item => item.containerPath.endsWith('/Routines[1]'))!;
    const header = oldResult.data!.sourceElements!.find(item => item.sourcePath === encoded.sourcePath)!;
    if (mode === 'missing name') { delete header.attributes.Name; encoded.attributes.Name = 'Different physical spelling'; }
    else delete header.attributes.EncodedType;
    const before = JSON.stringify(encoded);
    const comparison = diffParsedDocuments({ state: 'present', parseResult: oldResult }, { state: 'present', parseResult: newResult });
    if (mode === 'missing name') {
      expect(comparison.typed!.aois).toEqual([]);
      expect(comparison.coverage.limits).toContainEqual(expect.objectContaining({ message: 'Decoded comparison is unavailable for encoded Routine . Use Raw to inspect the payload.' }));
    } else {
      expect(comparison.typed!.aois).toMatchObject([{ name: 'OpaqueOwner', routineDiffs: [{ name: 'Protected', kind: 'added' }] }]);
      expect(comparison.coverage.limits).toContainEqual(expect.objectContaining({ message: 'Decoded comparison is unavailable for encoded content Protected. Use Raw to inspect the payload.' }));
    }
    expect(JSON.stringify(encoded)).toBe(before);
  });
});
