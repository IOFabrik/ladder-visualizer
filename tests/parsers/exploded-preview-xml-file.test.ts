import { describe, expect, it } from 'vitest';
import { createPreviewOperation } from '../../src/parsers/exploded-preview/operation';
import { readXml } from '../../src/parsers/l5x/read-xml';

const encode = (text: string) => new TextEncoder().encode(text);
function read(input: string | Uint8Array) {
  const operation = createPreviewOperation();
  const { data, errors } = operation.decodeXml(typeof input === 'string' ? encode(input) : input, 'file.xml');
  const { failure } = operation;
  operation.dispose();
  // One bad file must not stop the other files of the same operation.
  expect(failure).toBeUndefined();
  return { data, codes: (errors ?? []).map(issue => issue.code) };
}

describe('one preview XML file', () => {
  it.each([
    ['attribute control', '<Vendor Keep="\u0001"/>'], ['attribute noncharacter', '<Vendor Keep="\uFFFF"/>'],
    ['attribute literal less-than', '<Vendor Keep="<"/>'], ['attribute zero reference', '<Vendor Keep="&#0;"/>'],
    ['attribute unknown entity', '<Vendor Keep="&unknown;"/>'], ['boolean attribute', '<Vendor Keep/>'],
    ['text control', '<Vendor>\u0001</Vendor>'], ['text noncharacter', '<Vendor>\uFFFF</Vendor>'], ['text zero reference', '<Vendor>&#0;</Vendor>'],
  ])('rejects the XML error: %s', (_label, xml) => {
    expect(read(xml)).toEqual({ data: undefined, codes: ['INVALID_XML'] });
  });

  it.each([
    '<Vendor Keep="yes"/>', '<Vendor Keep="&lt;"/>', '<Vendor Keep="&amp;#0;"/>', '<Vendor Keep="a\tb"/>',
    '<Vendor><![CDATA[&unknown; < a]]></Vendor>', '<!-- &unknown; < --><Vendor><?vendor &unknown; < ?></Vendor>',
    '<Vendor>\u{10FFFF}</Vendor>', '<Vendor>' + 'x'.repeat(8183) + '😀</Vendor>',
    '<Vendor Name="é"/>',
    '<?xml version="1.0"?><Vendor Name="é"/>',
    '<?xml version="1.0" encoding="UTF-8"?><Vendor Name="é"/>',
    '\uFEFF<?xml version="1.0" encoding="utf-8"?>\r\n<Vendor Name="é"/>',
    '<?xml version=\'1.0\' standalone=\'yes\'?><Vendor/>',
    '\uFEFF<?xml\tversion \t=\r\n"1.0"\r\nencoding=\'uTf-8\' standalone = "no" \t?>\r\n<Vendor/>',
    '<?other encoding="UTF-16"?><Vendor/>',
    '<Vendor><?other version="1.1"?></Vendor>',
    '<?xml-stylesheet type="text/xsl" href="example.xsl"?><Vendor/>',
    '<!-- <?XML version="1.1"?> --><Vendor/>',
    '<Vendor><![CDATA[<?XML version="1.1" encoding="UTF-16"?>]]></Vendor>',
    '<?xml version="1.0"?><!-- <?XML?> --><Vendor><![CDATA[<?xMl?>]]></Vendor>',
  ])('accepts the valid file %j and keeps its text', xml => {
    expect(read(xml)).toMatchObject({ data: { root: { name: 'Vendor' }, content: xml }, codes: [] });
  });

  it.each([
    [new Uint8Array([...encode('<Tag Name="'), 0xff, ...encode('"/>')]), 'INVALID_PREVIEW_XML_ENCODING'],
    [new Uint8Array([...encode('<Tag><Description>'), 0xc3, ...encode('</Description></Tag>')]), 'INVALID_PREVIEW_XML_ENCODING'],
    [encode('<?xml version="1.0" encoding="UTF-16"?><Tag Name="A"/>'), 'UNSUPPORTED_PREVIEW_XML_ENCODING'],
    [encode('<?xml version="1.0" encoding="ISO-8859-1"?><Tag Name="é"/>'), 'UNSUPPORTED_PREVIEW_XML_ENCODING'],
    [new Uint8Array([...encode('<?xml version="1.0" encoding="ISO-8859-1"?><Tag Name="'), 0xe9, ...encode('"/>')]), 'INVALID_PREVIEW_XML_ENCODING'],
  ])('rejects an invalid or unsupported encoding', (bytes, code) => {
    expect(read(bytes)).toEqual({ data: undefined, codes: [code] });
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
  ])('rejects the invalid or misplaced declaration %s', xml => {
    expect(read(xml)).toEqual({ data: undefined, codes: ['INVALID_XML'] });
  });

  it.each(['', '<!-- no element -->', '<First/><Second/>'])('rejects a file without exactly one root element: %j', xml => {
    expect(read(xml)).toEqual({ data: undefined, codes: ['INVALID_XML'] });
  });

  it('gives the values that XML defines, for a preview file and for a single L5X file', () => {
    const xml = '<Tag Name="&#84;est" Marker="A\tB" Note="1&#10;2&amp;#65;"><Description>&#55;</Description><Text>a<!-- note -->&#98;<![CDATA[ &#99; ]]></Text></Tag>';
    for (const file of [read(xml).data!, readXml(xml).data!]) {
      expect(file.xml.Tag).toEqual({ '@_Name': 'Test', '@_Marker': 'A B', '@_Note': '1\n2&#65;', Description: '7',
        Text: { '#text': 'ab', '#cdata': ' &#99; ' } });
      expect(file.sourceElements[0].attributes).toEqual({ Name: 'Test', Marker: 'A B', Note: '1\n2&#65;' });
      expect(file.content).toBe(xml);
    }
  });
});
