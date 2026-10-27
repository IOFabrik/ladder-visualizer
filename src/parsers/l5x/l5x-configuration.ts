import type { NormalizedConfigurationTagValue } from '../../types/normalized';
import { ensureArray, type L5XTagData } from './l5x-types';

/** Recognize the representation, never enumerate its possible attributes or axis types. */
export const CONFIGURATION_ELEMENTS = {
  Axis: 'AxisParameters',
  CoordinateSystem: 'CoordinateSystemParameters',
  MotionGroup: 'MotionGroupParameters',
  Message: 'MessageParameters',
} as const;

/** Shared by normalization and diagnostics for Data and DefaultData owners. */
export function readConfigurationData(data: L5XTagData | string): {
  values: NormalizedConfigurationTagValue[];
  unsupportedPaths: string[];
} | undefined {
  if (typeof data === 'string') return;
  const format = data['@_Format'];
  if (!format || !Object.prototype.hasOwnProperty.call(CONFIGURATION_ELEMENTS, format)) return;
  const elementName = CONFIGURATION_ELEMENTS[format as keyof typeof CONFIGURATION_ELEMENTS];
  const unsupportedPaths: string[] = [];
  const nodes = ensureArray(data[elementName]);
  if (!nodes.length) unsupportedPaths.push(`/${elementName}[1]`);
  for (const [key, value] of Object.entries(data)) {
    if (key === elementName || key === '@_Format' || key === '@_Length') continue;
    if (key.startsWith('#') && typeof value === 'string' && !value.trim()) continue;
    unsupportedPaths.push(key.startsWith('@_') ? `/@${key.slice(2)}` : `/${key}[1]`);
  }
  const values = nodes.map((node, index): NormalizedConfigurationTagValue => {
    const attributes: [string, string][] = [];
    const path = `/${elementName}[${index + 1}]`;
    if (typeof node === 'string') {
      if (node.trim()) unsupportedPaths.push(`${path}/#text`);
    } else {
      for (const [key, value] of Object.entries(node)) {
        if (key.startsWith('@_') && typeof value === 'string') {
          attributes.push([key.slice(2), value]);
        } else if (!(key.startsWith('#') && typeof value === 'string' && !value.trim())) {
          unsupportedPaths.push(`${path}/${key.startsWith('@_') ? `@${key.slice(2)}` : `${key}[1]`}`);
        }
      }
    }
    return { kind: 'configuration', elementName, attributes: Object.fromEntries(attributes) };
  });
  return { values, unsupportedPaths };
}
