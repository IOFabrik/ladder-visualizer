import { SaxesParser } from 'saxes';
import type { VerifiedExplodedPreviewSource } from './index-exploded-preview';
import type { PreviewOperation } from './operation';

const maxSchemaBytes = 256 * 1024;
const schemaAttributes = new Set(['Name', 'DataType', 'Dimensions', 'Radix', 'ExternalAccess', 'Suffix', 'InputTagSuffix', 'OutputTagSuffix', 'Format', 'Index']);
const children: Readonly<Record<string, readonly string[]>> = {
  Module: ['Communications'], Communications: ['ConfigTag', 'Connections'], Connections: ['Connection'], Connection: ['InputTag', 'OutputTag'],
  ConfigTag: ['Data'], InputTag: ['Data'], OutputTag: ['Data'], Data: ['DataValue', 'Structure', 'Array'],
  Structure: ['DataValueMember', 'StructureMember', 'ArrayMember'], StructureMember: ['DataValueMember', 'StructureMember', 'ArrayMember'],
  Array: ['Element'], ArrayMember: ['Element'], Element: ['Structure'],
};
const escapeAttribute = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
  .replace(/\t/g, '&#x9;').replace(/\n/g, '&#xA;').replace(/\r/g, '&#xD;');

/** Validate the full module stream while retaining only its compact decorated schema. */
export async function readModuleSchema(
  source: VerifiedExplodedPreviewSource,
  entry: { readonly path: string; readonly supplierPath: string; readonly sizeBytes: number },
  operation: PreviewOperation,
): Promise<Uint8Array> {
  const { path, supplierPath, sizeBytes } = entry;
  const parser = new SaxesParser({ xmlns: true });
  const decoder = new TextDecoder('utf-8', { fatal: true });
  const encoder = new TextEncoder();
  const output: Uint8Array[] = [];
  let outputSize = 0;
  type Frame = { name: string; retained: boolean; opening: string; representative?: boolean; candidate?: boolean };
  const stack: Frame[] = [];
  const emit = (part: string) => {
    const bytes = encoder.encode(part);
    if (bytes.length > maxSchemaBytes - outputSize) throw new Error('The module schema exceeds the response size limit.');
    outputSize += bytes.length;
    output.push(bytes);
  };
  parser.on('doctype', () => { throw new Error('Module schemas cannot contain document type declarations.'); });
  parser.on('xmldecl', ({ version, encoding }) => {
    if (version !== '1.0' || encoding && !/^utf-8$/i.test(encoding)) throw new Error('Module schemas require UTF-8 XML 1.0.');
  });
  parser.on('opentag', tag => {
    operation.chargeNodes(1, path);
    if (stack.length >= operation.limits.maxXmlDepth) throw new Error('The module schema exceeds the XML depth limit.');
    const name = tag.uri ? `{${tag.uri}}${tag.local}` : tag.local;
    if (stack.length === 0 && name !== 'Module') throw new Error('Expected a Module XML element.');
    const parent = stack[stack.length - 1];
    const attributes = Object.values(tag.attributes).filter(attribute => !attribute.uri && schemaAttributes.has(attribute.local));
    const opening = `<${name}${attributes.map(attribute => ` ${attribute.local}="${escapeAttribute(attribute.value)}"`).join('')}>`;
    let retained = !parent || parent.retained && !!children[parent.name]?.includes(name);
    if (name === 'Data' && attributes.find(attribute => attribute.local === 'Format')?.value !== 'Decorated') retained = false;
    const candidate = retained && name === 'Element';
    if (candidate) retained = false;
    if (name === 'Structure' && parent?.candidate) {
      const array = stack[stack.length - 2];
      if (array.retained && !array.representative) {
        array.representative = true;
        parent.retained = true;
        emit(parent.opening);
        retained = true;
      }
    }
    const frame: Frame = { name, retained, opening, ...(candidate ? { candidate } : {}) };
    stack.push(frame);
    if (retained) emit(opening);
  });
  parser.on('closetag', () => {
    const frame = stack.pop()!;
    if (frame.retained) emit(`</${frame.name}>`);
  });
  const consume = (bytes: Uint8Array) => {
    operation.check(path);
    parser.write(decoder.decode(bytes, { stream: true }));
  };
  if (source.readXmlSchema) {
    const bytes = await operation.wait(() => source.readXmlSchema!(supplierPath, maxSchemaBytes), path);
    if (!(bytes instanceof Uint8Array) || bytes.length === 0 || bytes.length > maxSchemaBytes) throw new Error('The preview adapter returned an invalid module schema length.');
    operation.chargeBytes(bytes.length, path);
    consume(bytes);
  } else {
    for (let offset = 0; offset < sizeBytes; offset += 16 * 1024) {
      const length = Math.min(16 * 1024, sizeBytes - offset);
      operation.chargeBytes(length, path);
      const bytes = await operation.wait(() => source.readBytes(supplierPath, { offset, length }), path);
      if (!(bytes instanceof Uint8Array) || bytes.length !== length) throw new Error('The preview adapter returned an invalid module byte range.');
      consume(bytes);
    }
  }
  parser.write(decoder.decode()).close();
  const result = new Uint8Array(outputSize);
  let offset = 0;
  for (const bytes of output) { result.set(bytes, offset); offset += bytes.length; }
  return result;
}
