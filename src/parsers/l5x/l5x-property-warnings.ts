import { createParseWarning, type ParseWarning } from '../parse-error';

/** Preserve the existing safe-integer coverage for task/program properties. */
export function collectPropertyNumericWarnings(kind: 'task' | 'program', source: object, path: string): ParseWarning[] {
  const attributes = source as Record<string, unknown>;
  const fields = kind === 'task' ? ['Rate', 'Watchdog'] : ['InitialStepIndex', 'EquipmentId', 'LastScanTime', 'MaxScanTime'];
  const label = kind === 'task' ? 'Task' : 'Program';
  const warnings: ParseWarning[] = [];
  for (const attribute of fields) {
    const value = attributes[`@_${attribute}`];
    if (value !== undefined && !Number.isSafeInteger(Number(value))) warnings.push(createParseWarning(
      `${label} ${attributes['@_Name']} has ${attribute} outside the normalized safe-integer range. The source representation was preserved.`,
      { code: kind === 'task' ? 'UNSUPPORTED_L5X_TASK_NUMERIC_VALUE' : 'UNSUPPORTED_L5X_PROGRAM_NUMERIC_VALUE', location: { path: `${path}/@${attribute}` } },
    ));
  }
  return warnings;
}
