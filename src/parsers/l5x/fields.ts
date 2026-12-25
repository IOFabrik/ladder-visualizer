import type { NormalizedProgramProperties, NormalizedTag, NormalizedTask, NormalizedTrend, NormalizedTrendPen } from '../../types/normalized';
import { createParseWarning, type ParseWarning } from '../parse-error';
import { parseOptionalBoolean, parseOptionalFloat, parseOptionalInteger } from './values';

/** How an attribute is read. The table only names a `custom` field: the reader of that entity has its own code for it. */
const readers = {
  text: (value: string) => value, boolean: parseOptionalBoolean, integer: parseOptionalInteger, float: parseOptionalFloat,
  custom: () => undefined,
};
/** Each attribute of an element, and its description, with the field that holds it. Reading, source positions and warnings share one table. */
type Fields<T> = Readonly<Record<string, readonly [field: keyof T & string, kind: keyof typeof readers]>>;
type AnyFields = Readonly<Record<string, readonly [field: string, kind: keyof typeof readers]>>;

export const TASK_FIELDS = {
  Name: ['name', 'text'], Description: ['description', 'custom'], Type: ['type', 'custom'], Class: ['class', 'custom'],
  Rate: ['rate', 'integer'], Priority: ['priority', 'integer'], Watchdog: ['watchdog', 'integer'],
  DisableUpdateOutputs: ['disableUpdateOutputs', 'boolean'], InhibitTask: ['inhibited', 'boolean'], Verified: ['verified', 'boolean'],
} as const satisfies Fields<NormalizedTask>;

export const TASK_EVENT_FIELDS = {
  EventTrigger: ['trigger', 'text'], EventTag: ['tag', 'text'], EnableTimeout: ['timeoutEnabled', 'boolean'],
} as const satisfies Fields<NonNullable<NormalizedTask['event']>>;

export const PROGRAM_FIELDS = {
  Name: ['name', 'text'], UId: ['uid', 'text'], ParentUId: ['parentUid', 'text'],
  Type: ['programType', 'text'], UseAsFolder: ['useAsFolder', 'boolean'],
  MainRoutineName: ['mainRoutineName', 'text'], PreStateRoutineName: ['preStateRoutineName', 'text'],
  FaultRoutineName: ['faultRoutineName', 'text'], ExecutingTaskName: ['executingTaskName', 'text'],
  TestEdits: ['testEdits', 'boolean'], Verified: ['verified', 'boolean'],
  EditsExist: ['editsExist', 'boolean'], Disabled: ['disabled', 'boolean'],
  InitialStepIndex: ['initialStepIndex', 'integer'], InitialState: ['initialState', 'text'],
  CompleteStateIfNotImpl: ['completeStateIfNotImplemented', 'text'], LossOfCommCmd: ['lossOfCommunicationCommand', 'text'],
  ExternalRequestAction: ['externalRequestAction', 'text'], EquipmentId: ['equipmentId', 'integer'],
  RecipePhaseNames: ['recipePhaseNames', 'text'], LastScanTime: ['lastScanTime', 'integer'], MaxScanTime: ['maxScanTime', 'integer'],
  SynchronizeRedundancyDataAfterExecution: ['synchronizeRedundancyDataAfterExecution', 'boolean'],
} as const satisfies Fields<NormalizedProgramProperties>;

export const TAG_FIELDS = {
  Name: ['name', 'text'], TagType: ['tagType', 'custom'], DataType: ['dataType', 'text'], Radix: ['radix', 'text'],
  Dimensions: ['dimensions', 'custom'], Constant: ['constant', 'boolean'], CanForce: ['canForce', 'boolean'],
  AliasFor: ['aliasFor', 'text'], ExternalAccess: ['externalAccess', 'custom'],
} as const satisfies Fields<NormalizedTag>;

export const TREND_FIELDS = {
  Name: ['name', 'text'], Description: ['description', 'custom'], UId: ['uid', 'text'], SamplePeriod: ['samplePeriod', 'integer'],
  NumberOfCaptures: ['numberOfCaptures', 'integer'], CaptureSizeType: ['captureSizeType', 'text'], CaptureSize: ['captureSize', 'integer'],
  StartTriggerType: ['startTriggerType', 'text'], StartTriggerTag1: ['startTriggerTag1', 'text'],
  StartTriggerOperation1: ['startTriggerOperation1', 'integer'], StartTriggerTargetType1: ['startTriggerTargetType1', 'text'],
  StartTriggerTargetValue1: ['startTriggerTargetValue1', 'text'], StartTriggerTargetTag1: ['startTriggerTargetTag1', 'text'],
  StartTriggerLogicalOperation: ['startTriggerLogicalOperation', 'text'], StartTriggerTag2: ['startTriggerTag2', 'text'],
  StartTriggerOperation2: ['startTriggerOperation2', 'integer'], StartTriggerTargetType2: ['startTriggerTargetType2', 'text'],
  StartTriggerTargetValue2: ['startTriggerTargetValue2', 'text'], StartTriggerTargetTag2: ['startTriggerTargetTag2', 'text'],
  PreSampleType: ['preSampleType', 'text'], PreSamples: ['preSamples', 'integer'],
  StopTriggerType: ['stopTriggerType', 'text'], StopTriggerTag1: ['stopTriggerTag1', 'text'],
  StopTriggerOperation1: ['stopTriggerOperation1', 'integer'], StopTriggerTargetType1: ['stopTriggerTargetType1', 'text'],
  StopTriggerTargetValue1: ['stopTriggerTargetValue1', 'text'], StopTriggerTargetTag1: ['stopTriggerTargetTag1', 'text'],
  StopTriggerLogicalOperation: ['stopTriggerLogicalOperation', 'text'], StopTriggerTag2: ['stopTriggerTag2', 'text'],
  StopTriggerOperation2: ['stopTriggerOperation2', 'integer'], StopTriggerTargetType2: ['stopTriggerTargetType2', 'text'],
  StopTriggerTargetValue2: ['stopTriggerTargetValue2', 'text'], StopTriggerTargetTag2: ['stopTriggerTargetTag2', 'text'],
  PostSampleType: ['postSampleType', 'text'], PostSamples: ['postSamples', 'integer'], TrendxVersion: ['trendxVersion', 'text'],
} as const satisfies Fields<NormalizedTrend>;

export const TREND_PEN_FIELDS = {
  Name: ['name', 'text'], Description: ['description', 'custom'], Color: ['color', 'text'], Visible: ['visible', 'boolean'], Width: ['width', 'integer'],
  Type: ['type', 'text'], Style: ['style', 'integer'], Marker: ['marker', 'integer'],
  Min: ['min', 'float'], Max: ['max', 'float'], EngUnits: ['engineeringUnits', 'text'],
} as const satisfies Fields<NormalizedTrendPen>;

/** Read the attributes that are present. An absent or unreadable value leaves its field out. */
export function readFields<T>(fields: Fields<T>, source: object): Partial<T> {
  const attributes = source as Record<string, string | undefined>;
  const result: Record<string, unknown> = {};
  for (const [attribute, [field, kind]] of Object.entries(fields)) {
    const text = attributes[`@_${attribute}`];
    const value = text === undefined ? undefined : readers[kind](text);
    if (value !== undefined) result[field] = value;
  }
  return result as Partial<T>;
}

/** The field that holds an attribute, or undefined when no field does. */
export const fieldOf = (fields: AnyFields, attribute: string): string | undefined =>
  Object.prototype.hasOwnProperty.call(fields, attribute) ? fields[attribute][0] : undefined;

const NUMERIC_CODES = { Task: 'UNSUPPORTED_L5X_TASK_NUMERIC_VALUE', Program: 'UNSUPPORTED_L5X_PROGRAM_NUMERIC_VALUE',
  Trend: 'UNSUPPORTED_L5X_TREND_NUMERIC_VALUE', 'Trend pen': 'UNSUPPORTED_L5X_TREND_NUMERIC_VALUE' } as const;
/** One warning for each integer attribute that a JavaScript number cannot hold exactly. */
export function collectNumericWarnings(kind: keyof typeof NUMERIC_CODES, fields: AnyFields, source: object, path: string): ParseWarning[] {
  const attributes = source as Record<string, string | undefined>;
  return Object.entries(fields).flatMap(([attribute, [, reader]]) => {
    const value = attributes[`@_${attribute}`];
    return reader !== 'integer' || value === undefined || Number.isSafeInteger(Number(value)) ? [] : [createParseWarning(
      `${kind} ${attributes['@_Name'] ?? '(unnamed)'} has ${attribute} outside the normalized safe-integer range. The source representation was preserved.`,
      { code: NUMERIC_CODES[kind], location: { path: `${path}/@${attribute}` } },
    )];
  });
}
