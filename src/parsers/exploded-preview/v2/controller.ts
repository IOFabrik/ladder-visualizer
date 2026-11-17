import type { DecodedXml, OrderedXmlNode } from '../../l5x/read-xml';
import type { PreviewDiagnostic, PreviewSnapshot } from '../inventory';
import { PreviewOperationError } from '../operation';
import { V2_LAYOUT, type PreviewLayout } from './layout';
import { readModules } from './modules';
import { orderAois } from './order-aois';
import { readOwners, type PreviewOwner } from './shared/read-owners';
import {
  findXmlAttachment, findXmlChild, readXmlCollection, readXmlFile,
  type XmlAssemblyState, type XmlAttachment, type XmlFileOrigin, type StructuredTextFileOrigin,
} from './shared/read-xml-collection';

export interface PreviewController {
  readonly available: boolean;
  readonly decoded?: DecodedXml;
  readonly controller?: XmlAttachment;
  readonly programs: readonly PreviewOwner[];
  readonly aois: readonly PreviewOwner[];
  readonly files: ReadonlyMap<string, DecodedXml>;
  readonly origins: ReadonlyMap<OrderedXmlNode, XmlFileOrigin>;
  readonly textOrigins: ReadonlyMap<OrderedXmlNode, StructuredTextFileOrigin>;
  readonly sidecars: ReadonlySet<string>;
  readonly diagnostics: readonly PreviewDiagnostic[];
}

/** Assemble controller families and program XML; normalize only after all readers. */
export function readController(snapshot: PreviewSnapshot, layout: PreviewLayout): PreviewController {
  const state: XmlAssemblyState = { files: new Map(), origins: new Map(), diagnostics: [...snapshot.diagnostics, ...layout.diagnostics] };
  let decoded: DecodedXml | undefined;
  let controller: XmlAttachment | undefined;
  let programs: PreviewOwner[] = [], aois: PreviewOwner[] = [];
  try {
    snapshot.operation.check();
    if (layout.available) {
      const skeleton = layout.entries.find(entry => entry.role === 'skeleton');
      if (!skeleton) {
        state.diagnostics.push({ code: 'MISSING_PREVIEW_SKELETON', path: `${V2_LAYOUT.root}/${V2_LAYOUT.root}.xml`,
          message: 'The v2 preview requires its controller skeleton.' });
      } else {
        const file = readXmlFile(snapshot, skeleton.path, state, 0);
        decoded = file?.decoded;
        const root = file?.name === V2_LAYOUT.root
          ? findXmlAttachment({ grouped: file.decoded.xml, ordered: file.decoded.ordered }, V2_LAYOUT.root, { materializeEmpty: false }) : undefined;
        controller = findXmlChild(root, 'Controller', { materializeEmpty: false });
        if (file && !controller) state.diagnostics.push({ code: 'INVALID_PREVIEW_SKELETON', path: skeleton.path,
          message: 'The skeleton requires one RSLogix5000Content/Controller attachment path.' });
      }
      for (const name of ['DataTypes', 'Modules', 'AlarmDefinitions', 'Tags', 'Tasks', 'Trends', 'DataLogs'] as const) {
        const entries = layout.entries.filter(entry => entry.role === 'collection' && entry.collection === name && !entry.owner);
        if (!entries.length) continue;
        const parent = findXmlChild(controller, name);
        if (name === 'Modules') readModules(snapshot, entries, parent, state);
        else readXmlCollection(snapshot, entries, parent, state, 3);
      }
      if (layout.entries.some(entry => entry.owner?.kind === 'program')) {
        programs = readOwners(snapshot, layout.entries, findXmlChild(controller, 'Programs'), state, 'program');
      }
      if (layout.entries.some(entry => entry.owner?.kind === 'aoi')) {
        aois = readOwners(snapshot, layout.entries, findXmlChild(controller, 'AddOnInstructionDefinitions'), state, 'aoi');
      }
      orderAois(snapshot, controller, state);
      snapshot.operation.check();
    }
  } catch (error) {
    if (!(error instanceof PreviewOperationError)) throw error;
    state.diagnostics.push({ code: error.issue.code ?? 'PREVIEW_OPERATION_FAILED', path: error.issue.location?.path ?? '', message: error.issue.message });
  }
  const diagnostics = [...new Map(state.diagnostics.map(issue => [JSON.stringify([issue.code, issue.path, issue.message]), issue])).values()];
  return { available: layout.available && !!controller && !snapshot.operation.failure
    && snapshot.diagnostics.every(issue => issue.code === 'PREVIEW_READ_FAILED'),
    ...(decoded ? { decoded } : {}), ...(controller ? { controller } : {}),
    programs, aois, files: state.files, origins: state.origins,
    textOrigins: state.textOrigins ?? new Map(), sidecars: state.sidecars ?? new Set(), diagnostics };
}
