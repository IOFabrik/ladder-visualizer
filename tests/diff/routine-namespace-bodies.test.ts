import { describe, expect, it, vi } from 'vitest';
import * as parsers from '../../src/parsers';
import { diffDocuments } from '../../src/diff/diffDocuments';
import { compareRoutineSources } from '../../src/diff/compareRoutineSources';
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
  previous.document, current.document, previous.resource, current.resource, owner,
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
