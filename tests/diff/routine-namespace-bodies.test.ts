import { expectNoTypedChanges } from './expect-records';
import { describe, expect, it, vi } from 'vitest';
import * as parsers from '../../src/parsers';
import { diffDocuments } from '../../src/diff/diffDocuments';
import { compareRoutineSources, indexRoutineSources } from '../../src/diff/compareRoutineSources';
import type { PlcResource } from '../../src/types';

type Language = 'RLL' | 'ST' | 'FBD';
type Boundary = 'body' | 'leaf' | 'reset' | 'foreign-body-reset-leaf';
const owner = { kind: 'program' as const, name: 'P' };
function source(type: Language, changed: boolean, boundary: Boundary, description?: string) {
  const bodyNamespace = boundary === 'body' || boundary === 'foreign-body-reset-leaf' ? ' xmlns="urn:foreign"' : '';
  const leafNamespace = boundary === 'leaf' ? ' xmlns="urn:foreign"' : boundary === 'foreign-body-reset-leaf' ? ' xmlns=""' : '';
  const body = type === 'RLL' ? `<RLLContent${bodyNamespace}><Rung${leafNamespace} Number="0" Type="N"><Text><![CDATA[${changed ? 'XIC(A)OTE(B);' : 'NOP();'}]]></Text></Rung></RLLContent>`
    : type === 'ST' ? `<STContent${bodyNamespace}><Line${leafNamespace} Number="0"><![CDATA[Output := ${changed ? 2 : 1};]]></Line></STContent>`
      : `<FBDContent${bodyNamespace} SheetSize="A4" SheetOrientation="Landscape"><Sheet${leafNamespace} Number="1"><IRef ID="0" X="10" Y="10" Operand="${changed ? 'Current' : 'Previous'}"/></Sheet></FBDContent>`;
  return `<RSLogix5000Content TargetType="Controller" TargetName="C"><Controller Name="C"><Programs><Program Name="P"><Routines${boundary === 'reset' ? ' xmlns="urn:foreign"' : ''}><Routine${boundary === 'reset' ? ' xmlns=""' : ''} Name="R" Type="${type}">${description ? `<Description>${description}</Description>` : ''}${body}</Routine></Routines></Program></Programs></Controller></RSLogix5000Content>`;
}
function parsed(text: string) {
  const result = parsers.parseDocumentString(text, 'l5x');
  expect(result.success).toBe(true);
  const document = result.data!, resource = document.resources.find((item): item is Extract<PlcResource, { kind: 'routine' }> => item.kind === 'routine')!;
  return { document, resource };
}
const compare = (previous: ReturnType<typeof parsed>, current: ReturnType<typeof parsed>) => compareRoutineSources(
  indexRoutineSources(previous.document), indexRoutineSources(current.document), previous.resource, current.resource, owner,
);

describe('native routine body namespace evidence', () => {
  it.each((['RLL', 'ST', 'FBD'] as const).flatMap(type => (['body', 'leaf'] as const).flatMap(boundary => [false, true].map(reverse => ({ type, boundary, reverse })))))('uses Raw for foreign $type $boundary XML: reverse=$reverse', ({ type, boundary, reverse }) => {
    const previousSource = source(type, false, boundary), currentSource = source(type, true, boundary);
    const previous = parsed(previousSource), current = parsed(currentSource);
    expect(compare(previous, current).available).toBe(false);
    const result = diffDocuments({ state: 'present', source: reverse ? currentSource : previousSource }, { state: 'present', source: reverse ? previousSource : currentSource });
    expect(result.source.status).toBe('different');
    expect(result.typed?.programs).toEqual([]);
    expect(result.coverage.limits).toEqual(expect.arrayContaining(['previous', 'current'].map(revision => expect.objectContaining({
      code: 'UNAVAILABLE_ROUTINE_CONTENT', revision, sourcePath: previous.resource.sourcePath,
    }))));
    expect(result.oldRevision).toMatchObject({ state: 'present', source: reverse ? currentSource : previousSource, parseResult: { success: true } });
    expect(result.newRevision).toMatchObject({ state: 'present', source: reverse ? previousSource : currentSource, parseResult: { success: true } });
  });

  it.each(['RLL', 'ST', 'FBD'] as const)('preserves supported %s routine header changes beside unavailable foreign bodies', type => {
    const previous = parsed(source(type, false, 'body')), current = parsed(source(type, true, 'body', 'New header'));
    const result = compare(previous, current);
    expect(result.available).toBe(false);
    expect(result.diff).toMatchObject({ name: 'R', kind: 'modified', bodyComparison: 'unavailable', propertyChanges: [{ property: 'description', newValue: 'New header' }] });
    expect(result.diff?.oldRoutine).toBe(previous.resource.data);
    expect(result.diff?.newRoutine).toBe(current.resource.data);
    expect(result.diff?.rungDiffs).toBeUndefined();
    expect(result.diff?.stDiff).toBeUndefined();
    expect(result.diff?.fbdDiff).toBeUndefined();
  });

  it.each(['RLL', 'ST', 'FBD'] as const)('keeps an explicit native %s routine namespace reset comparable', type => {
    const previousSource = source(type, false, 'reset'), currentSource = source(type, true, 'reset');
    expect(compare(parsed(previousSource), parsed(currentSource)).available).toBe(true);
    const result = diffDocuments({ state: 'present', source: previousSource }, { state: 'present', source: currentSource });
    expect(result.typed?.programs[0].routineDiffs).toMatchObject([{ name: 'R', kind: 'modified' }]);
    expect(result.coverage.limits.some(limit => limit.code === 'UNAVAILABLE_ROUTINE_CONTENT')).toBe(false);
  });

  it.each(['RLL', 'ST', 'FBD'] as const)('does not establish native %s body ownership through a reset descendant of a foreign body', type => {
    expect(compare(parsed(source(type, false, 'foreign-body-reset-leaf')), parsed(source(type, true, 'foreign-body-reset-leaf'))).available).toBe(false);
  });

  it.each(['rung Text', 'rung Comment', 'FBD element', 'FBD wire', 'FBD description', 'FBD TextBox text'] as const)('keeps comparison-relevant foreign %s payload unavailable', field => {
    const make = (changed: boolean) => {
      let text = source(field.startsWith('rung') ? 'RLL' : 'FBD', false, 'reset');
      if (field === 'rung Text') text = text.replace('<Text>', '<Text xmlns="urn:foreign">').replace('NOP();', changed ? 'XIC(A)OTE(B);' : 'NOP();');
      if (field === 'rung Comment') text = text.replace('</Rung>', `<Comment xmlns="urn:foreign">${changed ? 'Current' : 'Previous'}</Comment></Rung>`);
      if (field === 'FBD element') text = text.replace('<IRef ', '<IRef xmlns="urn:foreign" ').replace('Operand="Previous"', `Operand="${changed ? 'Current' : 'Previous'}"`);
      if (field === 'FBD wire') text = text.replace('</Sheet>', `<ORef ID="1" X="80" Y="10" Operand="Out1"/><ORef ID="2" X="80" Y="80" Operand="Out2"/><Wire xmlns="urn:foreign" FromID="0" ToID="${changed ? 2 : 1}"/></Sheet>`);
      if (field === 'FBD description') text = text.replace('</Sheet>', `<Description xmlns="urn:foreign">${changed ? 'Current' : 'Previous'}</Description></Sheet>`);
      if (field === 'FBD TextBox text') text = text.replace('</Sheet>', `<TextBox ID="1" X="80" Y="10" Width="100"><Text xmlns="urn:foreign">${changed ? 'Current' : 'Previous'}</Text></TextBox></Sheet>`);
      return text;
    };
    const previousSource = make(false), currentSource = make(true);
    expect(compare(parsed(previousSource), parsed(currentSource)).available).toBe(false);
    const result = diffDocuments({ state: 'present', source: previousSource }, { state: 'present', source: currentSource });
    expect(result.typed?.programs).toEqual([]);
    expect(result.coverage.limits.some(limit => limit.code === 'UNAVAILABLE_ROUTINE_CONTENT')).toBe(true);
  });

  it.each((['RLL', 'ST', 'FBD'] as const).flatMap(type => [false, true].map(nativeEdit => ({ type, nativeEdit }))))('retains $type comparison beside unrelated foreign extensions: nativeEdit=$nativeEdit', ({ type, nativeEdit }) => {
    const make = (changed: boolean) => {
      const extension = `<VendorExtension xmlns="urn:foreign"><Text xmlns="">${changed ? 'Current' : 'Previous'} extension</Text></VendorExtension>`;
      const text = source(type, changed && nativeEdit, 'reset');
      return type === 'RLL' ? text.replace('</Rung>', extension + '</Rung>')
        : type === 'ST' ? text.replace('</Line>', extension + '</Line>')
          : text.replace(/(<IRef[^>]*?)\/>/, '$1>' + extension + '</IRef>');
    };
    const previousSource = make(false), currentSource = make(true);
    expect(compare(parsed(previousSource), parsed(currentSource)).available).toBe(true);
    const result = diffDocuments({ state: 'present', source: previousSource }, { state: 'present', source: currentSource });
    if (nativeEdit) expect(result.typed?.programs[0].routineDiffs).toMatchObject([{ name: 'R', kind: 'modified' }]);
    else expectNoTypedChanges(result.typed);
    expect(result.source.status).toBe('different');
    expect(result.coverage.limits.some(limit => limit.code === 'UNAVAILABLE_ROUTINE_CONTENT')).toBe(false);
    expect(result.oldRevision).toMatchObject({ source: previousSource });
    expect(result.newRevision).toMatchObject({ source: currentSource });
  });

  it('uses retained namespace headers without reparsing or mutating either model', () => {
    const previous = parsed(source('RLL', false, 'leaf')), current = parsed(source('RLL', true, 'leaf'));
    const snapshot = JSON.stringify([previous.document, current.document]), parse = vi.spyOn(parsers, 'parseDocumentString');
    try {
      expect(compare(previous, current).available).toBe(false);
      expect(parse).not.toHaveBeenCalled();
      expect(JSON.stringify([previous.document, current.document])).toBe(snapshot);
    } finally { parse.mockRestore(); }
  });
});
