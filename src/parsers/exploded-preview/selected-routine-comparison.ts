import type { NormalizedRoutine, PlcDocument, PlcVendorFragment } from '../../types';
import { ensureArray } from '../l5x/l5x-types';
import type { DecodedXml, XmlNode } from '../l5x/read-xml';

/** Source evidence for exactly one routine. It contains no invented controller context. */
export function selectedRoutineComparisonDocument(routine: NormalizedRoutine, logical: DecodedXml): PlcDocument {
  const sourcePath = logical.sourceElements.find(element => element.name === 'Routine')!.sourcePath;
  const diagrams = ensureArray((logical.xml.Routine as XmlNode).FBDContent) as PlcVendorFragment['value'][];
  const fragments = logical.sourceElements.filter(element => element.name === 'FBDContent' && element.parentPath === sourcePath)
    .map<PlcVendorFragment>((element, position) => ({ path: element.sourcePath, reason: 'source-representation', value: diagrams[position] }));
  return { source: { format: 'l5x', targetType: 'Routine', targetName: routine.name, containsContext: false },
    resources: [{ kind: 'routine', id: sourcePath, sourcePath, role: 'target', data: routine }],
    sourceElements: logical.sourceElements, encodedData: logical.encodedData, targetIds: [sourcePath], fragments, mappings: [] };
}
