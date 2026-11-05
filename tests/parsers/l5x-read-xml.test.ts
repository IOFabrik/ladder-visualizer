import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseDocumentString } from '../../src';
import { L5XParser } from '../../src/parsers/l5x';
import { ensureArray, L5X_STRUCTURE_MEMBER_ORDER, type L5XTag } from '../../src/parsers/l5x/l5x-types';

const routine = '\uFEFF<Routine Type="RLL" Name="Logic">\r\n<RLLContent><Rung Number="0"><Text><![CDATA[XIC(Ready);]]></Text></Rung></RLLContent>\r\n</Routine>';
const wrapped = (body: string) => `<RSLogix5000Content TargetName="C" TargetType="Controller"><Controller Name="C">${body}</Controller></RSLogix5000Content>`;

describe('existing single-file behavior captured before XML decoder extraction', () => {
  it('rejects a standalone fragment as a full document through parse and validate', () => {
    expect(parseDocumentString(routine, 'l5x')).toMatchObject({ success: false,
      errors: [{ code: 'MISSING_REQUIRED_FIELD', location: { path: 'RSLogix5000Content' } }] });
    expect(new L5XParser().validate(routine)).toMatchObject({ success: false,
      errors: [{ code: 'MISSING_REQUIRED_FIELD' }] });
  });

  it.each(['previous', 'current'])('retains the %s fixture target, source attributes and scoped instructions', side => {
    const source = readFileSync(join(__dirname, '../fixtures/exploded-preview/day-of-week', `${side}.L5X`), 'utf8');
    const result = parseDocumentString(source, 'l5x');
    expect(result.success).toBe(true);
    expect(result.data?.source).toMatchObject({ format: 'l5x', softwareRevision: '34.01', targetName: 'DayOfWeekFixture' });
    expect(result.data?.resources.filter(resource => resource.kind === 'rung')).toHaveLength(4);
    expect(result.data?.resources.find(resource => resource.kind === 'routine')).toMatchObject({
      data: { name: 'Test_DOW', rungs: [{ number: 0 }, { number: 1 }, { number: 2 }, { number: 3 }] },
    });
  });
});

describe('guarded XML fragment decoder', () => {
  it('exposes grouped and ordered XML, physical source attributes and untouched BOM/CRLF text', async () => {
    const { readXml } = await import('../../src/parsers/l5x/read-xml');
    const result = readXml(routine);
    expect(result.success).toBe(true);
    expect(result.data?.content).toBe(routine);
    expect(result.data?.xml.Routine).toMatchObject({ '@_Type': 'RLL', '@_Name': 'Logic',
      RLLContent: { Rung: { Text: { '#cdata': 'XIC(Ready);' } } } });
    expect(result.data?.ordered[0][':@']).toEqual({ '@_Type': 'RLL', '@_Name': 'Logic' });
    expect(Object.keys(result.data!.ordered[0][':@'] as Record<string, string>)).toEqual(['@_Type', '@_Name']);
    expect(result.data?.sourceElements[0]).toEqual({ sourcePath: '/Routine', name: 'Routine',
      attributes: { Type: 'RLL', Name: 'Logic' } });
    expect(result.data?.sourceElements.map(element => element.sourcePath)).toContain('/Routine/RLLContent[1]/Rung[1]/Text[1]');
  });

  it('retains interleaved decorated structure members as well as grouped values', async () => {
    const { readXml } = await import('../../src/parsers/l5x/read-xml');
    const result = readXml('<Tag Name="Recipe"><Data Format="Decorated"><Structure DataType="T">' +
      '<DataValueMember Name="First" DataType="DINT" Value="7" />' +
      '<ArrayMember Name="Middle" DataType="DINT" Dimensions="1"><Element Index="[0]" Value="8" /></ArrayMember>' +
      '<DataValueMember Name="Last" DataType="BOOL" Value="1" />' +
      '</Structure></Data></Tag>');
    expect(result.success).toBe(true);
    const tag = result.data!.xml.Tag as L5XTag;
    const data = ensureArray(tag.Data)[0];
    if (typeof data === 'string') throw new Error('Expected decorated data');
    const structure = ensureArray(data.Structure)[0];
    expect(ensureArray(structure.DataValueMember).map(member => member['@_Value'])).toEqual(['7', '1']);
    expect(structure[L5X_STRUCTURE_MEMBER_ORDER]?.map(member => [member.kind, member.value['@_Name']]))
      .toEqual([['atomic', 'First'], ['array', 'Middle'], ['atomic', 'Last']]);
  });

  it('retains mixed protected text and CDATA spelling and CRLF payloads', async () => {
    const { readXml } = await import('../../src/parsers/l5x/read-xml');
    const body = '<EncodedData EncodedType="Routine" Name="Hidden">before &amp;\r\n<![CDATA[raw &amp;\r\n]]>after\r\n</EncodedData>';
    const result = readXml(body);
    expect(result.data?.encodedData[0]).toMatchObject({ attributes: { EncodedType: 'Routine', Name: 'Hidden' },
      payload: 'before &amp;\r\nraw &amp;\r\nafter\r\n' });
    const document = parseDocumentString(wrapped(body), 'l5x');
    expect(document.success).toBe(true);
    expect(document.data?.encodedData[0].payload).toBe(result.data?.encodedData[0].payload);
  });

  it.each([
    ['malformed', '<Routine><Broken></Routine>', undefined, 'INVALID_XML'],
    ['DTD', '<!DOCTYPE Routine [<!ENTITY value "boom">]><Routine />', undefined, 'UNSAFE_XML_ENTITY'],
    ['nodes', '<Routine><A /><B /></Routine>', { resourceLimits: { maxXmlNodes: 2 } }, 'XML_NODE_LIMIT_EXCEEDED'],
    ['depth', '<Routine><A><B></B></A></Routine>', { resourceLimits: { maxXmlDepth: 2 } }, 'XML_DEPTH_LIMIT_EXCEEDED'],
    ['bytes', '<Routine />', { resourceLimits: { maxSourceBytes: 2 } }, 'SOURCE_BYTE_LIMIT_EXCEEDED'],
  ] as const)('preserves the %s guard failure before decoding', async (_label, source, options, code) => {
    const { readXml } = await import('../../src/parsers/l5x/read-xml');
    expect(readXml(source, options)).toMatchObject({ success: false, errors: [{ code }] });
    expect(new L5XParser().parseDocument(source, options)).toMatchObject({ success: false, errors: [{ code }] });
    expect(new L5XParser().validate(source, options)).toMatchObject({ success: false, errors: [{ code }] });
  });
});
