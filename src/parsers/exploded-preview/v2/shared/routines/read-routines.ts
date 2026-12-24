import { L5X_SOURCE_ATTRIBUTES, readSourceAttributes } from '../../../../l5x/l5x-types';
import type { OrderedXmlNode, XmlNode } from '../../../../l5x/read-xml';
import type { PreviewSnapshot } from '../../../inventory';
import type { XmlAssemblyState, XmlFileRoot } from '../read-xml-collection';

const isObject = (value: unknown): value is XmlNode => typeof value === 'object' && value !== null && !Array.isArray(value);
const values = (value: unknown): unknown[] => Array.isArray(value) ? value : [value];

/** Pinned LadderLogicLineNumberTransformer: direct bodies, then direct rungs only. */
export function restoreRllNumbers(snapshot: Pick<PreviewSnapshot, 'operation'>, root: XmlFileRoot, state: XmlAssemblyState): void {
  if (!isObject(root.grouped)) return;
  const rootNamespace = state.origins.get(root.ordered)!.sourceElement.attributes.xmlns ?? '';
  const bodies = values(root.grouped.RLLContent);
  let bodyIndex = 0;
  for (const body of root.ordered[root.name] as OrderedXmlNode[]) {
    snapshot.operation.check(root.path);
    if (!Array.isArray(body.RLLContent)) continue;
    const groupedBody = bodies[bodyIndex++];
    // XElement.Elements("RLLContent") / Elements("Rung") match only the
    // empty namespace, including an explicit xmlns="" reset in unknown XML.
    const namespace = state.origins.get(body)!.sourceElement.attributes.xmlns ?? rootNamespace;
    if (namespace || !isObject(groupedBody)) continue;
    const rungs = values(groupedBody.Rung);
    let rungIndex = 0, number = 0;
    for (const rung of body.RLLContent as OrderedXmlNode[]) {
      snapshot.operation.check(root.path);
      if (!Array.isArray(rung.Rung)) continue;
      const index = rungIndex++, original = rungs[index];
      const origin = state.origins.get(rung)!;
      if (origin.sourceElement.attributes.xmlns ?? namespace) continue;
      const restoredNumber = String(number++);
      const grouped = isObject(original) ? original : original === '' ? {} : { '#text': original };
      // Empty/text leaves acquire an object to carry Number. Both views use
      // native logical attributes; the origin keeps the physical declaration.
      const nativeAttributes = { Number: restoredNumber, ...Object.fromEntries(
        Object.entries(readSourceAttributes(rung[':@'])).filter(([key]) => key !== 'Number')) };
      if (!isObject(original)) Object.defineProperty(grouped, L5X_SOURCE_ATTRIBUTES, { value: nativeAttributes });
      else Object.assign(readSourceAttributes(grouped), nativeAttributes);
      const attributes = Object.entries(grouped).filter(([key]) => key.startsWith('@_') && key !== '@_Number');
      for (const key of Object.keys(grouped)) if (key.startsWith('@_')) delete grouped[key];
      grouped['@_Number'] = restoredNumber;
      for (const [key, value] of attributes) grouped[key] = value;
      if (Array.isArray(groupedBody.Rung)) groupedBody.Rung[index] = grouped;
      else groupedBody.Rung = grouped;
      rung[':@'] = { '@_Number': restoredNumber, ...Object.fromEntries(
        Object.entries((rung[':@'] ?? {}) as XmlNode).filter(([key]) => key !== '@_Number')) };
      Object.defineProperty(rung[':@'], L5X_SOURCE_ATTRIBUTES, { value: nativeAttributes });
    }
  }
}
