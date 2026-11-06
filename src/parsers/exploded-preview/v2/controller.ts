import type { DecodedXml, OrderedXmlNode } from '../../l5x/read-xml';
import type { PreviewDiagnostic, PreviewSnapshot } from '../inventory';
import { PreviewOperationError } from '../operation';
import { V2_LAYOUT, type PreviewLayout } from './layout';
import {
  findXmlAttachment, readXmlCollection, readXmlFile,
  type XmlAssemblyState, type XmlAttachment, type XmlFileOrigin,
} from './shared/read-xml-collection';

export interface PreviewController {
  readonly available: boolean;
  readonly decoded?: DecodedXml;
  readonly controller?: XmlAttachment;
  readonly files: ReadonlyMap<string, DecodedXml>;
  readonly origins: ReadonlyMap<OrderedXmlNode, XmlFileOrigin>;
  readonly diagnostics: readonly PreviewDiagnostic[];
}

/** Assemble only the skeleton and simple controller families; normalize after later readers. */
export function readController(snapshot: PreviewSnapshot, layout: PreviewLayout): PreviewController {
  const state: XmlAssemblyState = { files: new Map(), origins: new Map(), diagnostics: [...layout.diagnostics] };
  let decoded: DecodedXml | undefined;
  let controller: XmlAttachment | undefined;
  try {
    snapshot.operation.check();
    if (layout.available) {
      const skeleton = layout.entries.find(entry => entry.role === 'skeleton');
      if (!skeleton) {
        state.diagnostics.push({ code: 'MISSING_PREVIEW_SKELETON', path: `${V2_LAYOUT.root}/${V2_LAYOUT.root}.xml`,
          message: 'The v2 preview requires its controller skeleton.' });
      } else {
        const file = readXmlFile(snapshot, skeleton.path, state);
        decoded = file?.decoded;
        const root = file?.name === V2_LAYOUT.root
          ? findXmlAttachment({ grouped: file.decoded.xml, ordered: file.decoded.ordered }, V2_LAYOUT.root) : undefined;
        controller = findXmlAttachment(root, 'Controller');
        if (file && !controller) state.diagnostics.push({ code: 'INVALID_PREVIEW_SKELETON', path: skeleton.path,
          message: 'The skeleton requires one RSLogix5000Content/Controller attachment path.' });
      }
      for (const name of ['DataTypes', 'AlarmDefinitions', 'Tags', 'Tasks', 'Trends', 'DataLogs'] as const) {
        const entries = layout.entries.filter(entry => entry.role === 'collection' && entry.collection === name && !entry.owner);
        readXmlCollection(snapshot, entries, findXmlAttachment(controller, name), state);
      }
      snapshot.operation.check();
    }
  } catch (error) {
    if (!(error instanceof PreviewOperationError)) throw error;
    state.diagnostics.push({ code: error.issue.code ?? 'PREVIEW_OPERATION_FAILED', path: error.issue.location?.path ?? '', message: error.issue.message });
  }
  return { available: layout.available && !!controller && state.diagnostics.length === 0,
    ...(decoded ? { decoded } : {}), ...(controller ? { controller } : {}),
    files: state.files, origins: state.origins, diagnostics: state.diagnostics };
}
