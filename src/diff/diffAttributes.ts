import type { ChangeKind } from './types';

export interface AttributeDiffRow {
  name: string;
  oldValue?: string;
  newValue?: string;
  kind: ChangeKind | 'unchanged';
}

/** Compare exported text exactly; absence and an empty attribute are distinct. */
export function diffAttributes(
  previous: Readonly<Record<string, string>> = {},
  current: Readonly<Record<string, string>> = {}
): AttributeDiffRow[] {
  return [...new Set([...Object.keys(previous), ...Object.keys(current)])].sort().map(name => {
    const oldValue = Object.prototype.hasOwnProperty.call(previous, name) ? previous[name] : undefined;
    const newValue = Object.prototype.hasOwnProperty.call(current, name) ? current[name] : undefined;
    return {
      name, oldValue, newValue,
      kind: oldValue === newValue ? 'unchanged' : oldValue === undefined ? 'added' : newValue === undefined ? 'removed' : 'modified',
    };
  });
}
