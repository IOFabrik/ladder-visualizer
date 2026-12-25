import type {
  L5XAlarmConfig, L5XAlarmParameters, L5XArray, L5XComment, L5XDataValue, L5XElement, L5XForceData, L5XTag, L5XTagData,
  L5XTagStructure,
} from './l5x-types';
import {
  ensureArray, extractText, L5X_STRUCTURE_MEMBER_ORDER, L5X_TAG_DATA_VALUE_ORDER, parseBoolean,
} from './l5x-types';
import type {
  ExternalAccess, NormalizedAlarmTagValue, NormalizedArrayElement, NormalizedArrayTagValue, NormalizedAtomicTagValue,
  NormalizedDecoratedTagValue, NormalizedStructureTagValue, NormalizedTag, NormalizedTagComment, NormalizedTagData,
  NormalizedTagForceData, NormalizedTagType, TagScope,
} from '../../types/normalized';
import { readConfigurationData } from './l5x-configuration';
import { readFields, TAG_FIELDS } from './fields';
import { extractNodeText, isString, parseIntegerList } from './values';

export function normalizeControllerTags(tags: L5XTag | L5XTag[] | undefined): NormalizedTag[] {
  const tagArray = ensureArray(tags);
  return tagArray.map((tag) => normalizeTag(tag, 'Controller'));
}

export function normalizeProgramTags(
  tags: L5XTag | L5XTag[] | undefined,
  programName: string
): NormalizedTag[] {
  const tagArray = ensureArray(tags);
  return tagArray.map((tag) => normalizeTag(tag, 'Program', programName));
}

export function normalizeTag(tag: L5XTag, scope: TagScope, programName?: string): NormalizedTag {
  const tagTypeMap: Record<string, NormalizedTagType> = {
    Base: 'Base',
    Alias: 'Alias',
    Produced: 'Produced',
    Consumed: 'Consumed',
  };

  return {
    ...readFields<NormalizedTag>(TAG_FIELDS, tag),
    name: tag['@_Name'],
    dataType: tag['@_DataType'],
    tagType: tagTypeMap[tag['@_TagType']] || 'Unknown',
    dimensions: parseIntegerList(tag['@_Dimensions']),
    externalAccess: normalizeExternalAccess(tag['@_ExternalAccess']),
    scope,
    programName,
    description: extractText(tag.Description),
    comments: normalizeTagComments(tag.Comments?.Comment),
    forceData: ensureArray(tag.ForceData).map(normalizeForceData),
    data: ensureArray(tag.Data).map(normalizeTagData),
    value: extractTagValue(tag),
  };
}

/** An unknown value gives no access. `unknownAccess` reports it. */
export function normalizeExternalAccess(access: string | undefined): ExternalAccess | undefined {
  switch (access) {
    case 'Read/Write':
      return 'ReadWrite';
    case 'Read Only':
      return 'ReadOnly';
    case 'None':
      return 'None';
    default:
      return undefined;
  }
}

/** A message for a declaration with an access value that Studio 5000 does not define. */
export const unknownAccess = (name: string, access: string | undefined): string | undefined =>
  access === undefined || normalizeExternalAccess(access) ? undefined : `${name} has the unknown external access ${JSON.stringify(access)}.`;

function extractTagValue(tag: L5XTag): unknown {
  const data = ensureArray(tag.Data);
  // Studio exports can include both representations of a composite tag.
  // Keep its L5K text as the tag's value shortcut; AOI defaults use the
  // separate scalar-only rule in extractDefaultValue.
  const hasDecoratedComposite = data.some((entry) =>
    entry['@_Format'] === 'Decorated' &&
    (entry.Array !== undefined || entry.Structure !== undefined)
  );
  if (hasDecoratedComposite) {
    const l5kData = data.find((entry) => entry['@_Format'] === 'L5K');
    const text = extractNodeText(l5kData)?.trim();
    if (text) return parseScalarDefault(text);
  }
  return extractDefaultValue(tag.Data);
}

export function normalizeTagData(data: L5XTagData | string): NormalizedTagData {
  if (typeof data === 'string') return { text: data, values: [] };
  const text = extractNodeText(data);
  const length = data['@_Length'] === undefined ? undefined : Number(data['@_Length']);
  const orderedValues = data[L5X_TAG_DATA_VALUE_ORDER];
  const values: NormalizedDecoratedTagValue[] = readConfigurationData(data)?.values ?? (orderedValues
    ? orderedValues.map((entry) => {
        switch (entry.kind) {
          case 'atomic':
            return normalizeAtomicValue(entry.value);
          case 'array':
            return normalizeArrayValue(entry.value);
          case 'structure':
            return normalizeStructureValue(entry.value);
          case 'alarmDigital':
            return normalizeAlarmParameters(entry.value, 'digital');
          case 'alarmAnalog':
            return normalizeAlarmParameters(entry.value, 'analog');
          case 'alarmConfig':
            return normalizeAlarmConfig(entry.value);
        }
      })
    : [
        ...ensureArray(data.DataValue).map(normalizeAtomicValue),
        ...ensureArray(data.Array).map(normalizeArrayValue),
        ...ensureArray(data.Structure).map(normalizeStructureValue),
        ...ensureArray(data.AlarmDigitalParameters).map((alarm) => normalizeAlarmParameters(alarm, 'digital')),
        ...ensureArray(data.AlarmAnalogParameters).map((alarm) => normalizeAlarmParameters(alarm, 'analog')),
        ...ensureArray(data.AlarmConfig).map(normalizeAlarmConfig),
      ]);
  return {
    ...(data['@_Format'] !== undefined ? { format: data['@_Format'] } : {}),
    ...(length !== undefined && Number.isSafeInteger(length) && length >= 0 ? { length } : {}),
    ...(text !== undefined ? { text } : {}),
    values,
  };
}

function normalizeAtomicValue(value: L5XDataValue): NormalizedAtomicTagValue {
  const scalar = value['@_Value'] ?? extractNodeText(value);
  return {
    kind: 'atomic',
    ...(value['@_Name'] !== undefined ? { name: value['@_Name'] } : {}),
    ...(value['@_DataType'] !== undefined ? { dataType: value['@_DataType'] } : {}),
    ...(value['@_Radix'] !== undefined ? { radix: value['@_Radix'] } : {}),
    ...(scalar !== undefined ? { value: scalar } : {}),
    ...(value['@_ForceValue'] !== undefined ? { forceValue: value['@_ForceValue'] } : {}),
  };
}

function normalizeArrayValue(array: L5XArray): NormalizedArrayTagValue {
  return {
    kind: 'array',
    ...(array['@_Name'] !== undefined ? { name: array['@_Name'] } : {}),
    ...(array['@_DataType'] !== undefined ? { dataType: array['@_DataType'] } : {}),
    dimensions: parseIntegerList(array['@_Dimensions']),
    ...(array['@_Radix'] !== undefined ? { radix: array['@_Radix'] } : {}),
    elements: ensureArray(array.Element).map(normalizeArrayElement),
  };
}

function normalizeArrayElement(element: L5XElement): NormalizedArrayElement {
  return {
    index: parseIntegerList(element['@_Index']),
    ...(element['@_Value'] !== undefined ? { value: element['@_Value'] } : {}),
    ...(element['@_ForceValue'] !== undefined ? { forceValue: element['@_ForceValue'] } : {}),
    structures: ensureArray(element.Structure).map(normalizeStructureValue),
  };
}

export function normalizeStructureValue(structure: L5XTagStructure): NormalizedStructureTagValue {
  const orderedMembers = structure[L5X_STRUCTURE_MEMBER_ORDER];
  const members: NormalizedDecoratedTagValue[] = orderedMembers
    ? orderedMembers.map((member) => {
        switch (member.kind) {
          case 'atomic':
            return normalizeAtomicValue(member.value);
          case 'structure':
            return normalizeStructureValue(member.value);
          case 'array':
            return normalizeArrayValue(member.value);
        }
      })
    : [
        ...ensureArray(structure.DataValueMember).map(normalizeAtomicValue),
        ...ensureArray(structure.StructureMember).map(normalizeStructureValue),
        ...ensureArray(structure.ArrayMember).map(normalizeArrayValue),
      ];
  return {
    kind: 'structure',
    ...(structure['@_Name'] !== undefined ? { name: structure['@_Name'] } : {}),
    ...(structure['@_DataType'] !== undefined ? { dataType: structure['@_DataType'] } : {}),
    members,
  };
}

function normalizeAlarmParameters(
  alarm: L5XAlarmParameters,
  alarmType: 'analog' | 'digital'
): NormalizedAlarmTagValue {
  return {
    kind: 'alarm',
    alarmType,
    parameters: Object.fromEntries(
      Object.entries(alarm)
        .filter(([name, value]) => name.startsWith('@_') && typeof value === 'string')
        .map(([name, value]) => [name.slice(2), value])
    ),
  };
}

function normalizeAlarmConfig(config: L5XAlarmConfig): NormalizedAlarmTagValue {
  const messages = ensureArray(config.Messages?.Message).map((message) => {
    const id = message['@_ID'] === undefined ? undefined : Number(message['@_ID']);
    return {
      ...(message['@_Type'] !== undefined ? { type: message['@_Type'] } : {}),
      ...(id !== undefined && Number.isSafeInteger(id) ? { id } : {}),
      ...(message.Text?.['@_Lang'] !== undefined ? { language: message.Text['@_Lang'] } : {}),
      ...(extractNodeText(message.Text) !== undefined
        ? { text: extractNodeText(message.Text) }
        : {}),
    };
  });
  return {
    kind: 'alarm',
    alarmType: 'config',
    parameters: {},
    ...(extractText(config.AlarmClass) !== undefined
      ? { alarmClass: extractText(config.AlarmClass) }
      : {}),
    ...(extractText(config.HMICmd) !== undefined ? { hmiCommand: extractText(config.HMICmd) } : {}),
    ...(messages.length ? { messages } : {}),
  };
}

export function normalizeTagComments(
  comments: L5XComment | L5XComment[] | undefined
): NormalizedTagComment[] {
  return ensureArray(comments).map((comment) => {
    const localizedTexts = ensureArray(comment.LocalizedComment).flatMap((localized) => {
      const values = ensureArray(localized.Value);
      const texts = values.length ? values : [extractNodeText(localized)].filter(isString);
      return texts.map((text) => ({
        ...(localized['@_Lang'] !== undefined ? { language: localized['@_Lang'] } : {}),
        text,
      }));
    });
    const directValues = ensureArray(comment.Value);
    const mixedText = extractNodeText(comment);
    const values = [...(mixedText !== undefined ? [mixedText] : []), ...directValues];
    const directText = values[0];
    return {
      ...(comment['@_Operand'] !== undefined ? { operand: comment['@_Operand'] } : {}),
      ...(directText !== undefined ? { text: directText } : {}),
      values,
      ...(comment['@_Unused'] !== undefined
        ? { unused: parseBoolean(comment['@_Unused']) }
        : {}),
      localizedTexts,
    };
  });
}

function normalizeForceData(force: L5XForceData): NormalizedTagForceData {
  const value = extractNodeText(force);
  return {
    ...(force['@_Format'] !== undefined ? { format: force['@_Format'] } : {}),
    ...(value !== undefined ? { value } : {}),
  };
}

/** The default value of a parameter or local tag: every exported representation, and the scalar shortcut. */
export function readDefaults(data: L5XTagData | string | (L5XTagData | string)[] | undefined): { defaultData?: NormalizedTagData[]; defaultValue?: unknown } {
  const defaultValue = extractDefaultValue(data);
  return {
    ...(data !== undefined ? { defaultData: ensureArray(data).map(normalizeTagData) } : {}),
    ...(defaultValue !== undefined ? { defaultValue } : {}),
  };
}

function extractDefaultValue(defaultData: L5XTagData | string | (L5XTagData | string)[] | undefined): unknown {
  if (!defaultData) return undefined;

  const dataArray = ensureArray(defaultData);
  // The decorated representation is authoritative. A composite value has no
  // scalar shortcut; callers use defaultData for its typed recursive tree.
  for (const data of dataArray.filter((entry): entry is L5XTagData => typeof entry !== 'string' && entry['@_Format'] === 'Decorated')) {
    if (data.Array !== undefined || data.Structure !== undefined) return undefined;
    const values = ensureArray(data.DataValue);
    if (values.length === 1) {
      const value = values[0]['@_Value'];
      if (value !== undefined) return parseScalarDefault(value);
    }
  }
  for (const format of ['L5K', 'String']) {
    for (const data of dataArray.filter((entry): entry is L5XTagData => typeof entry !== 'string' && entry['@_Format'] === format)) {
      const text = extractNodeText(data)?.trim();
      if (text) return parseScalarDefault(text);
    }
  }
  return undefined;
}

function parseScalarDefault(value: string): number | string {
  if (value === '') return value;
  const number = Number(value);
  // Keep large PLC integers exact instead of exposing a rounded scalar shortcut.
  if (!Number.isFinite(number) || (Number.isInteger(number) && !Number.isSafeInteger(number))) {
    return value;
  }
  return number;
}
