import { createParseWarning, type ParseWarning } from '../parse-error';
import { readConfigurationData } from './l5x-configuration';
import { ensureArray, type L5XArray, type L5XArrayMember, type L5XTagData, type L5XTagStructure } from './l5x-types';

const SUPPORTED_FORMATS = new Set(['L5K', 'String', 'Decorated', 'Alarm']);
const DECORATED_NODES = new Set([
  'DataValue', 'Array', 'Structure', 'AlarmAnalogParameters', 'AlarmDigitalParameters', 'AlarmConfig',
]);

/** The tag, parameter or local tag that has the data. */
interface DataOwner {
  /** Name for a message, such as "Tag Motor". */
  readonly label: string;
  readonly code: string;
  /** Path of the data elements, without the position. */
  readonly path: string;
}

/** Report the Data or DefaultData of any owner that the normalized values do not cover. */
export function collectDataWarnings(
  source: L5XTagData | string | (L5XTagData | string)[] | undefined, { label, code, path }: DataOwner,
): ParseWarning[] {
  const warnings: ParseWarning[] = [];
  const warn = (message: string, at: string) => warnings.push(createParseWarning(
    `${message} The source representation was preserved.`, { code, location: { path: at } }));
  ensureArray(source).forEach((data, index) => {
    const dataPath = `${path}[${index + 1}]`;
    const configuration = readConfigurationData(data);
    if (configuration) {
      for (const suffix of configuration.unsupportedPaths) {
        warn('Configuration data has missing or unsupported content beyond its attribute table.', `${dataPath}${suffix}`);
      }
      return;
    }
    const format = typeof data === 'string' ? undefined : data['@_Format'];
    if (format === undefined) return void warn(`${label} has data without a Format attribute.`, dataPath);
    if (!SUPPORTED_FORMATS.has(format)) return void warn(`${label} uses unsupported data encoding ${format}.`, `${dataPath}/@Format`);
    for (const key of Object.keys(data)) {
      if (key.startsWith('@_') || key.startsWith('#') || (format === 'Decorated' || format === 'Alarm') && DECORATED_NODES.has(key)) continue;
      warn(`${label} contains unsupported ${format} data node ${key}.`, `${dataPath}/${key}[1]`);
    }
  });
  return warnings;
}

/** Report the array sizes and positions of a default value that a list of numbers cannot hold. */
export function collectExtentWarnings(
  source: L5XTagData | string | (L5XTagData | string)[] | undefined, { label, code, path }: DataOwner,
): ParseWarning[] {
  const warnings: ParseWarning[] = [];
  const warn = (message: string, at: string) => warnings.push(createParseWarning(`${label} ${message}`, { code, location: { path: at } }));
  const array = (value: L5XArray | L5XArrayMember, at: string) => {
    const dimensions = value['@_Dimensions'];
    if (dimensions !== undefined && !isIntegerList(dimensions)) {
      warn('has array dimensions that cannot be represented as safe integer extents.', `${at}/@Dimensions`);
    }
    ensureArray(value.Element).forEach((element, index) => {
      const elementPath = `${at}/Element[${index + 1}]`, position = element['@_Index'];
      if (position === undefined || !isIntegerList(position)) {
        warn('has a missing or unrepresentable array element index.', position === undefined ? elementPath : `${elementPath}/@Index`);
      }
      ensureArray(element.Structure).forEach((item, itemIndex) => structure(item, `${elementPath}/Structure[${itemIndex + 1}]`));
    });
  };
  const structure = (value: L5XTagStructure, at: string) => {
    ensureArray(value.ArrayMember).forEach((item, index) => array(item, `${at}/ArrayMember[${index + 1}]`));
    ensureArray(value.StructureMember).forEach((item, index) => structure(item, `${at}/StructureMember[${index + 1}]`));
  };
  ensureArray(source).forEach((data, index) => {
    if (typeof data === 'string' || data['@_Format'] !== 'Decorated' && data['@_Format'] !== 'Alarm') return;
    ensureArray(data.Array).forEach((item, itemIndex) => array(item, `${path}[${index + 1}]/Array[${itemIndex + 1}]`));
    ensureArray(data.Structure).forEach((item, itemIndex) => structure(item, `${path}[${index + 1}]/Structure[${itemIndex + 1}]`));
  });
  return warnings;
}

export function isIntegerList(value: string): boolean {
  const trimmed = value.trim();
  const unwrapped = trimmed.startsWith('[') && trimmed.endsWith(']') ? trimmed.slice(1, -1) : trimmed;
  return /^\d+(?:[\s,]+\d+)*$/.test(unwrapped) && unwrapped.split(/[\s,]+/).every(part => Number.isSafeInteger(Number(part)));
}
