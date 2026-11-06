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
  const projectFiles = paths.map(path => ({ path, kind: 'modified', previous: { state: 'captured', sizeBytes: 1 }, current: { state: 'captured', sizeBytes: 1 } }));
  const comparison = { previous, current, projectFiles } as unknown as ExplodedPreviewComparison;
  const focused = { previous: { routine: oldRoutine }, current: { routine: newRoutine } } as AffectedPreviewRoutine;
  expect(focusedPreviewFiles(comparison, focused)).toEqual([projectFiles[1], projectFiles[2], projectFiles[4]]);
  expect(focusedPreviewFiles(comparison, undefined)).toEqual([]);
  expect(previous.ownersOf).toHaveBeenCalledWith('body.st');
  expect(current.ownersOf).toHaveBeenCalledWith('body.st');
});
