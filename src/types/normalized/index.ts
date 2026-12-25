/**
 * Normalized domain types - vendor-agnostic internal representation
 * that all format parsers produce.
 */

// Controller
export type {
  NormalizedController, NormalizedAOI, NormalizedModule, ModuleUsage, ModuleCategory, ModulePort,
  ModuleConnection, PortType, AOIParameter, AOILocalTag, AOIParameterUsage, AOIClass,
} from './controller';

// Program
export type {
  NormalizedProgram, NormalizedProgramParameter, NormalizedProgramLocalTag, ProgramParameterUsage,
} from './program';

// Task
export type { NormalizedTask, NormalizedTaskType, NormalizedTaskClass } from './task';

// Trends and quick-watch lists
export type { NormalizedTrend, NormalizedTrendPen, NormalizedQuickWatchList } from './trend';

// Routine
export type {
  NormalizedRoutine, NormalizedRoutineBody, NormalizedRoutineType, STLine, NormalizedFBDPosition, NormalizedFBDPlaceholderReason,
  NormalizedFBDDiagnostic, NormalizedFBDConnector, NormalizedFBDPort, NormalizedFBDBlock,
  NormalizedFBDPlaceholder, NormalizedFBDElement, NormalizedFBDConnection, NormalizedFBDAttachment,
  NormalizedFBDSheet, NormalizedFBDBody,
} from './routine';

// Rung
export type { NormalizedRung } from './rung';

// Tag
export type {
  NormalizedTag, NormalizedTagType, TagScope, ExternalAccess, NormalizedTagComment, NormalizedTagForceData,
  NormalizedAtomicTagValue, NormalizedArrayElement, NormalizedArrayTagValue, NormalizedStructureTagValue,
  NormalizedAlarmTagValue, NormalizedConfigurationTagValue, NormalizedDecoratedTagValue, NormalizedTagData,
} from './tag';

// Data Type
export type { NormalizedDataType, NormalizedDataTypeMember, DataTypeClass, DataTypeUsage } from './data-type';

export type {
  PlcDocument, PlcResource, PlcResourceData, PlcResourceRole, PlcExportTarget,
  PlcVendorFragment, PlcSourceMapping, PlcSourceElement, ParsedXmlValue, PlcEncodedData,
} from './document';
export type { NormalizedControllerProperties, NormalizedProgramProperties, NormalizedAOIProperties } from './properties';
