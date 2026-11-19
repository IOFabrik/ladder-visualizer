import { expect } from 'vitest';
import type { L5XDiff } from '../../src/diff/types';

/** Unresolved correspondence remains inspectable without becoming a supported edit. */
export function expectNoTypedChanges(diff: L5XDiff | undefined): void {
  expect(diff).toBeDefined();
  expect(diff!.controllerInfo.changes).toEqual([]);
  expect(diff!.programs).toEqual([]);
  expect(diff!.tasks).toEqual([]);
  expect(diff!.tags).toEqual([]);
  expect(diff!.dataTypes).toEqual([]);
  expect(diff!.aois).toEqual([]);
  expect(diff!.modules).toEqual([]);
}
