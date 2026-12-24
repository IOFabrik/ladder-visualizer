import { describe, expect, it } from 'vitest';
import { createPreviewOperation } from '../../src/parsers/exploded-preview/operation';
import { readXml } from '../../src/parsers/l5x/read-xml';
import { readXmlFile, type XmlAssemblyState } from '../../src/parsers/exploded-preview/v2/shared/read-xml-collection';

const encode = (text: string) => new TextEncoder().encode(text);
function read(input: string | Uint8Array) {
  const operation = createPreviewOperation();
  const state: XmlAssemblyState = { files: new Map(), origins: new Map(), diagnostics: [] };
  const root = readXmlFile({ operation, readRaw: () => typeof input === 'string' ? encode(input) : input }, 'file.xml', state);
  const { failure } = operation;
  operation.dispose();
  // One bad file must not stop the other files of the same operation.
  expect(failure).toBeUndefined();
  return { root, codes: state.diagnostics.map(issue => issue.code), state };
}

describe('one preview XML file', () => {
  it.each([
    ['attribute control', '<Vendor Keep="\u0001"/>'], ['attribute noncharacter', '<Vendor Keep="\uFFFF"/>'],
    ['attribute literal less-than', '<Vendor Keep="<"/>'], ['attribute zero reference', '<Vendor Keep="&#0;"/>'],
    ['attribute unknown entity', '<Vendor Keep="&unknown;"/>'], ['boolean attribute', '<Vendor Keep/>'],
    ['text control', '<Vendor>\u0001</Vendor>'], ['text noncharacter', '<Vendor>\uFFFF</Vendor>'], ['text zero reference', '<Vendor>&#0;</Vendor>'],
  ])('rejects the XML error: %s', (_label, xml) => {
    const { root, codes, state } = read(xml);
    expect(root).toBeUndefined();
    expect(codes).toEqual(['INVALID_XML']);
    expect(state.files.size).toBe(0);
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
    const { root, codes } = read(xml);
    expect(codes).toEqual([]);
    expect(root).toMatchObject({ name: 'Vendor', decoded: { content: xml } });
  });

  it.each([
    [new Uint8Array([...encode('<Tag Name="'), 0xff, ...encode('"/>')]), 'INVALID_PREVIEW_XML_ENCODING'],
    [new Uint8Array([...encode('<Tag><Description>'), 0xc3, ...encode('</Description></Tag>')]), 'INVALID_PREVIEW_XML_ENCODING'],
    [encode('<?xml version="1.0" encoding="UTF-16"?><Tag Name="A"/>'), 'UNSUPPORTED_PREVIEW_XML_ENCODING'],
    [encode('<?xml version="1.0" encoding="ISO-8859-1"?><Tag Name="é"/>'), 'UNSUPPORTED_PREVIEW_XML_ENCODING'],
    [new Uint8Array([...encode('<?xml version="1.0" encoding="ISO-8859-1"?><Tag Name="'), 0xe9, ...encode('"/>')]), 'INVALID_PREVIEW_XML_ENCODING'],
  ])('rejects an invalid or unsupported encoding', (bytes, code) => {
    expect(read(bytes)).toMatchObject({ root: undefined, codes: [code] });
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
    expect(read(xml)).toMatchObject({ root: undefined, codes: ['INVALID_PREVIEW_XML_DECLARATION'] });
  });

  it.each(['', '<!-- no element -->', '<First/><Second/>'])('rejects a file without exactly one root element: %j', xml => {
    const { root, codes } = read(xml);
    expect(root).toBeUndefined();
    expect(codes).toEqual([xml.startsWith('<First') ? 'INVALID_PREVIEW_XML_ROOT' : 'INVALID_XML']);
  });

  it('keeps a text of character references that is only a space where xml:space asks for it', () => {
    const { root } = read('<Tag><Kept xml:space="preserve" Id="1">&#32;</Kept><Dropped Id="2">&#32;</Dropped>'
      + '<Outer xml:space="preserve"><Inherited Id="3">&#32;</Inherited><Reset xml:space="default" Id="4">&#32;</Reset></Outer></Tag>');
    const { Kept, Dropped, Outer } = (root!.grouped as Record<string, Record<string, Record<string, string>>>);
    expect([Kept, Dropped, Outer.Inherited, Outer.Reset].map(node => '#text' in node)).toEqual([true, false, true, false]);
  });

  it('gives the values that XML defines and keeps the physical spelling of the attributes', () => {
    const { root } = read('<Tag Name="&#84;est" Marker="A\tB"><Description>&#55;</Description><Text>a<!-- note -->&#98;<![CDATA[ &#99; ]]></Text></Tag>');
    expect(root!.grouped).toMatchObject({ '@_Name': 'Test', '@_Marker': 'A B', Description: '7' });
    expect(root!.decoded.sourceElements[0].attributes).toEqual({ Name: '&#84;est', Marker: 'A\tB' });
    // A single L5X file keeps the spelling of the export in both places.
    const file = readXml('<Tag Name="&#84;est" Marker="A\tB"><Description>&#55;</Description></Tag>').data!;
    expect(file.sourceElements[0].attributes).toEqual({ Name: '&#84;est', Marker: 'A\tB' });
    expect(file.xml.Tag).toMatchObject({ '@_Name': '&#84;est', Description: '&#55;' });
  });
});
