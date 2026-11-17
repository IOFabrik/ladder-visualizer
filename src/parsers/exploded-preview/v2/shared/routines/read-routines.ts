import { L5X_SOURCE_ATTRIBUTES, readSourceAttributes } from '../../../../l5x/l5x-types';
import type { OrderedXmlNode, XmlNode } from '../../../../l5x/read-xml';
import type { PreviewSnapshot } from '../../../inventory';
import type { PreviewLayoutEntry } from '../../layout';
import { readRootAttributes } from '../read-root-attributes';
import { restoreStructuredText } from './structured-text';
import {
  findXmlChild, readXmlCollection,
  type XmlAssemblyState, type XmlAttachment, type XmlFileRoot,
} from '../read-xml-collection';

/** A physical program or AOI owner supplies only its own child routes. */
export interface PreviewRoutineOwner {
  readonly directory: string;
  readonly attachment?: XmlAttachment;
  readonly entries: readonly PreviewLayoutEntry[];
}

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
      state.origins.set(rung, Object.freeze({ ...origin, derivedAttributes: Object.freeze(['Number']) }));
    }
  }
}

/** Restore a physical owner's detached routine XML and structured-text sidecars. */
export function readRoutines(snapshot: PreviewSnapshot, owner: PreviewRoutineOwner, state: XmlAssemblyState): void {
  const entries = owner.entries.filter(entry => entry.role === 'routine' && entry.owner?.directory === owner.directory);
  const sidecars = owner.entries.filter(entry => entry.role === 'structured-text' && entry.owner?.directory === owner.directory);
  if (!entries.length && !sidecars.length) return;
  const parent = findXmlChild(owner.attachment, 'Routines');
  readXmlCollection(snapshot, entries, parent, state, 5, roots => {
    const accepted = roots.filter(root => {
      snapshot.operation.check(root.path);
      // XElement.Load/save also changes the existing parser's supported Name view.
      // Keep original ordered/source attributes while deriving this grouped field.
      if (!readRootAttributes(root, snapshot, ['Name'])) {
        state.diagnostics.push({ code: 'INVALID_PREVIEW_ROUTINE_ATTRIBUTES', path: root.path,
          message: 'The routine metadata attributes cannot be interpreted safely.' });
        return false;
      }
      if (isObject(root.grouped) && root.grouped.FBDContent !== undefined) {
        const bodies = values(root.grouped.FBDContent);
        if (bodies.length !== 1 || isObject(bodies[0]) && Object.prototype.hasOwnProperty.call(bodies[0], '@_OnlineEditType')) {
          state.diagnostics.push({ code: 'UNSUPPORTED_FBD_ONLINE_EDIT', path: root.path,
            message: 'The routine contains repeated or online-edit FBD bodies. Use Raw to inspect the separate edit variants.' });
          return false;
        }
      }
      restoreRllNumbers(snapshot, root, state);
      return true;
    });
    const unavailable = restoreStructuredText(snapshot, accepted, sidecars, state);
    return accepted.filter(root => !unavailable.has(root));
  });
}
