import { expect, it, vi } from 'vitest';
import type { AffectedPreviewRoutine, ExplodedPreviewComparison, ExplodedPreviewRevision, PlcResource } from '../../src';
import { focusedPreviewFiles } from '../../demo/preview-files';

it('links changed originals by exact routine ownership, including sidecars, without descriptor/name guesses', () => {
  const oldRoutine = { kind: 'routine', id: 'old', sourcePath: '/old', data: { name: 'Logic' } } as PlcResource;
  const newRoutine = { ...oldRoutine, id: 'new', sourcePath: '/new' } as PlcResource;
  const otherRoutine = { ...newRoutine };
  const paths = ['descriptor.xml', 'actual.xml', 'body.st', 'other.xml', 'shared.xml'];
  const revision = (owners: Record<string, PlcResource[]>) => ({ ownersOf: vi.fn(path => owners[path] ?? []) }) as unknown as ExplodedPreviewRevision;
  const previous = revision({ 'actual.xml': [oldRoutine], 'shared.xml': [oldRoutine, otherRoutine] });
  const current = revision({ 'body.st': [newRoutine], 'other.xml': [otherRoutine], 'shared.xml': [otherRoutine, newRoutine] });
  const subjects = paths.map(path => ({ file: { path, status: 'modified' },
    previous: { path, owners: previous.ownersOf(path) }, current: { path, owners: current.ownersOf(path) } }));
  const comparison = { previous, current, subjects } as unknown as ExplodedPreviewComparison;
  const focused = { previous: { routine: oldRoutine }, current: { routine: newRoutine } } as AffectedPreviewRoutine;
  vi.clearAllMocks();
  expect(focusedPreviewFiles(comparison, focused)).toEqual([subjects[1], subjects[2], subjects[4]]);
  expect(focusedPreviewFiles(comparison, undefined)).toEqual([]);
  expect(previous.ownersOf).not.toHaveBeenCalled();
  expect(current.ownersOf).not.toHaveBeenCalled();
});
