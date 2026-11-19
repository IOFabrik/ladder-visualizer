import type { NormalizedRoutine, PlcDocument, PlcResource, PlcVendorFragment } from '../../types';
import type { DecodedXml, XmlNode } from '../l5x/read-xml';
import type { PreviewOperation } from './operation';
import { rebasePreviewSource } from './rebase-source';
import type { XmlAssemblyState } from './v2/shared/read-xml-collection';

/** Source evidence for exactly one routine. It contains no invented controller context. */
export function selectedRoutineComparisonDocument(routine: NormalizedRoutine, decoded: DecodedXml,
  state: XmlAssemblyState, operation: PreviewOperation): PlcDocument {
  const logical = rebasePreviewSource({ operation }, { decoded, files: state.files, origins: state.origins,
    textOrigins: state.textOrigins ?? new Map() }).decoded;
  const sourcePath = logical.sourceElements.find(element => element.name === 'Routine')!.sourcePath;
  const resources: PlcResource[] = [{ kind: 'routine', id: sourcePath, sourcePath, role: 'target', data: routine }];
  const rungHeaders = logical.sourceElements.filter(element => element.name === 'Rung' && /\/RLLContent\[\d+\]$/.test(element.parentPath ?? ''));
  if (rungHeaders.length === routine.rungs.length) for (const [index, header] of rungHeaders.entries()) {
    resources.push({ kind: 'rung', id: header.sourcePath, sourcePath: header.sourcePath, ownerId: sourcePath, role: 'context', data: routine.rungs[index] });
  }
  const lineHeaders = logical.sourceElements.filter(element => element.name === 'Line' && /\/STContent\[\d+\]$/.test(element.parentPath ?? ''));
  const mappings = lineHeaders.length === routine.stContent?.length ? lineHeaders.map((header, index) => ({
    resourceId: sourcePath, sourcePath: header.sourcePath + '/#cdata', field: `stContent.${index}.text`,
  })) : [];
  const fragments: PlcVendorFragment[] = [];
  if (routine.type === 'FBD') {
    const body = logical.sourceElements.find(element => element.name === 'FBDContent' && element.parentPath === sourcePath);
    const root = logical.xml.Routine as XmlNode | undefined;
    const value = root?.FBDContent;
    if (body && value && !Array.isArray(value)) fragments.push({ path: body.sourcePath,
      reason: 'source-representation', value: value as PlcVendorFragment['value'] });
  }
  return { source: { format: 'l5x', targetType: 'Routine', targetName: routine.name, containsContext: false }, resources,
    sourceElements: logical.sourceElements, encodedData: logical.encodedData, targetIds: [sourcePath], fragments, mappings };
}
