import type { PlcDocument } from '../../types/normalized';
import { xmlElements } from '../../xml/parse-xml';
import type { DecodedXml } from './read-xml';

/** Attach the original XML text to every SFC routine, which has no normalized body. */
export function attachSFCSources(document: PlcDocument, { root, content, sourceElements }: DecodedXml): void {
  const routines = new Map(document.resources.flatMap(resource =>
    resource.kind === 'routine' && resource.data.type === 'SFC' ? [[resource.sourcePath, resource.data]] : []));
  if (!routines.size) return;
  let index = 0;
  for (const { start, end } of xmlElements(root)) {
    const { sourcePath } = sourceElements[index++];
    const routine = routines.get(sourcePath);
    if (routine) routine.rawSource = { format: 'xml', text: content.slice(start, end), sourcePath, startOffset: start, endOffset: end };
  }
}
