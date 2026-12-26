/** Readers for text, numbers and lists in parsed L5X. */

export function extractNodeText(
  value: { '#text'?: string; '#cdata'?: string } | string | undefined
): string | undefined {
  if (typeof value === 'string') return value;
  return value?.['#cdata'] ?? value?.['#text'];
}

export function parseIntegerList(value: string | undefined): number[] {
  if (value === undefined) return [];
  if (/^\[\d{1,15}\]$/.test(value)) return [Number(value.slice(1, -1))]; // The index of most array elements.
  const unwrapped = value.trim().replace(/^\[/, '').replace(/\]$/, '');
  if (!unwrapped) return [];
  const parsed = unwrapped.split(/[\s,]+/).map((part) => Number(part.trim()));
  return parsed.every((item) => Number.isSafeInteger(item) && item >= 0) ? parsed : [];
}

export function parseOptionalBoolean(value: string | undefined): boolean | undefined {
  if (value === undefined) return undefined;
  return value === '1' || ['true', 'yes'].includes(value.toLowerCase());
}

export function isString(value: string | undefined): value is string {
  return value !== undefined;
}

/** A whole number that JavaScript holds exactly. Anything else, also an empty value, is undefined. */
export function parseOptionalInteger(value: string | undefined): number | undefined {
  const parsed = value?.trim() ? Number(value) : undefined;
  return Number.isSafeInteger(parsed) ? parsed : undefined;
}

export function parseOptionalFloat(value: string | undefined): number | undefined {
  if (value === undefined) return undefined;
  if (value === 'INF') return Number.POSITIVE_INFINITY;
  if (value === '-INF') return Number.NEGATIVE_INFINITY;
  if (value === 'NaN') return Number.NaN;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? undefined : parsed;
}

export function stringValue(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

export function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

export function ensureUnknownArray(value: unknown): unknown[] {
  return value === undefined ? [] : Array.isArray(value) ? value : [value];
}

/**
 * Parse date string to Date object
 * L5X dates can be in ISO format or other formats
 */
export function parseDate(dateString: string | undefined): Date | undefined {
  if (!dateString) return undefined;

  // Try parsing as ISO date
  const parsed = new Date(dateString);
  if (!isNaN(parsed.getTime())) {
    return parsed;
  }

  return undefined;
}
