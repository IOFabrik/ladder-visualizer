import { describe, expect, it } from 'vitest';
import { createPreviewOperation } from '../../src/parsers/exploded-preview/operation';
import { readModuleSchema } from '../../src/parsers/exploded-preview/module-schema';

const original = '<Module Name="Drive" CatalogNumber="unused"><Ports><Port Address="secret"/></Ports><Communications><ConfigTag><Data Format="L5K"><![CDATA[raw-value]]></Data></ConfigTag><Connections><Connection Name="Standard"><InputTag><Data Format="Decorated"><Structure DataType="AB:Drive:I:0"><DataValueMember Name="Flag" DataType="BOOL" Value="secret-value" ForceValue="secret-force"/><ArrayMember Name="Words" DataType="INT" Dimensions="50000">' + '<Element Index="[0]" Value="secret-array"/>'.repeat(10000) + '</ArrayMember><ArrayMember Name="Channels" DataType="AB:Channel" Dimensions="3"><Element Index="[0]" Value="skip"/><Element Index="[1]"><Structure DataType="AB:Channel"><DataValueMember Name="Ready" DataType="BOOL" Value="secret-value"/></Structure></Element><Element Index="[2]"><Structure DataType="AB:Channel"><DataValueMember Name="Ready" DataType="BOOL" Value="duplicate"/></Structure></Element></ArrayMember></Structure></Data></InputTag></Connection></Connections></Communications></Module>';
const path = 'module.xml';
const bytes = new TextEncoder().encode(original);
const entry = {path, supplierPath: path, sizeBytes: bytes.length};
const source = {entries: [entry], async readBytes(_path: string, range: {offset: number; length: number}) {return bytes.slice(range.offset, range.offset + range.length);}};

describe('module schema projection', () => {
  it('drops all scalar payloads and keeps one structured array representative with nested types', async () => {
    const operation = createPreviewOperation();
    try {
      const xml = new TextDecoder().decode(await readModuleSchema(source, entry, operation));
      expect(xml).not.toMatch(/secret|raw-value|duplicate|Value=|ForceValue=|Port/);
      expect(xml).toContain('Name="Words" DataType="INT" Dimensions="50000"');
      expect(xml).toContain('Name="Ready" DataType="BOOL"');
      expect(xml.match(/<Element /g)).toHaveLength(1);
      expect(xml).toContain('Index="[1]"');
      expect(xml.length).toBeLessThan(1500);
    } finally {operation.dispose();}
  });

  it.each(['<!DOCTYPE Module><Module/>', '<Module><Unclosed></Module>', '<Wrong/>'])('rejects invalid original XML: %s', async xml => {
    const data = new TextEncoder().encode(xml);
    const operation = createPreviewOperation();
    try {
      await expect(readModuleSchema({entries: [], async readBytes() {return data;}}, {...entry, sizeBytes: data.length}, operation)).rejects.toThrow();
    } finally {operation.dispose();}
  });

  it('enforces the compact output cap and validates adapter projections without reading originals', async () => {
    const operation = createPreviewOperation();
    try {
      const projected = {...source, async readBytes() {throw new Error('Unexpected original read');}, async readXmlSchema() {return new Uint8Array(256 * 1024 + 1);}};
      await expect(readModuleSchema(projected, entry, operation)).rejects.toThrow();
    } finally {operation.dispose();}
  });
});
