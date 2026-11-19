import type { PlcEncodedData, PlcSourceElement } from '../../types/normalized';
import { readSourceAttributes } from '../l5x/l5x-types';
import { collectEncodedData } from '../l5x/l5x-encoded-data';
import type { DecodedXml, OrderedXmlNode } from '../l5x/read-xml';
import { createParseError } from '../parse-error';
import type { PreviewSnapshot } from './inventory';
import type { PreviewController } from './v2/controller';
import type { PreviewFileOrigin } from './v2/shared/read-xml-collection';

/** Final logical occurrence headers; physical headers/payloads are never rewritten. */
export function rebasePreviewSource(snapshot: Pick<PreviewSnapshot, 'operation'>,
  assembly: Pick<PreviewController, 'files' | 'decoded' | 'origins' | 'textOrigins'>): {
  decoded: DecodedXml; origins: ReadonlyMap<string, PreviewFileOrigin>;
} {
  const payloads = new Map<PlcSourceElement, PlcEncodedData>();
  const incomplete = (path: string) => {
    snapshot.operation.stop(createParseError('The captured opaque XML evidence is incomplete.', {
      code: 'INCOMPLETE_PREVIEW_ENCODED_DATA',
    }), path);
    snapshot.operation.check(path);
  };
  for (const [path, file] of assembly.files) {
    let index = 0;
    for (const header of file.sourceElements) {
      snapshot.operation.check(path);
      if (header.name === 'EncodedData') {
        const payload = file.encodedData[index++];
        if (payload) payloads.set(header, payload);
      }
    }
    if (file.encodedData.length && index !== file.encodedData.length) incomplete(path);
  }
  const sourceElements: PlcSourceElement[] = [], encodedData: PlcEncodedData[] = [];
  const origins = new Map<string, PreviewFileOrigin>();
  const visit = (nodes: OrderedXmlNode[], parentPath?: string) => {
    const counts = new Map<string, number>();
    for (const node of nodes) {
      const element = Object.entries(node).find(([name, value]) =>
        name !== ':@' && !name.startsWith('#') && !name.startsWith('?') && Array.isArray(value));
      if (!element) continue;
      const [name, children] = element, origin = assembly.textOrigins.get(node) ?? assembly.origins.get(node)!;
      snapshot.operation.check(origin.path);
      const count = (counts.get(name) ?? 0) + 1;
      counts.set(name, count);
      const sourcePath = parentPath ? `${parentPath}/${name}[${count}]` : `/${name}`;
      origins.set(sourcePath, origin);
      sourceElements.push({ sourcePath, ...(parentPath ? { parentPath } : {}), name, attributes: readSourceAttributes(node[':@']) });
      if ('kind' in origin) { visit(children as OrderedXmlNode[], sourcePath); continue; }
      let payload = payloads.get(origin.sourceElement);
      if (name === 'EncodedData' && !payload) {
        // The legacy capture trigger misses compact <EncodedData/>. Only an
        // empty, attribute-free node can be read safely from the primary tree;
        // never recollect an opaque body or an already-grafted file tree.
        if (assembly.files.get(origin.path)?.encodedData.length === 0 && (children as OrderedXmlNode[]).length === 0
          && !Object.keys(origin.sourceElement.attributes).length && !Object.keys(readSourceAttributes(node[':@'])).length) {
          payload = collectEncodedData([node])[0];
          payloads.set(origin.sourceElement, payload);
        } else incomplete(origin.path);
      }
      if (payload) encodedData.push({ ...payload, attributes: { ...payload.attributes }, capabilities: { ...payload.capabilities },
        sourcePath, containerPath: parentPath ?? '' });
      // Reused physical nodes can occur twice in producer-compatible module
      // ordering. Emit every occurrence rather than replacing an identity map.
      visit(children as OrderedXmlNode[], sourcePath);
    }
  };
  visit(assembly.decoded!.ordered);
  return { decoded: { ...assembly.decoded!, sourceElements, encodedData }, origins };
}
