// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { PreviewComparisonPanel } from '../../demo/PreviewComparisonPanel';
import * as api from '../../src';

it('keeps side jobs independent, retains failed opened objects and aborts both on unmount', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const jobs: Array<{ signal: AbortSignal; resolve: (revision: api.ExplodedPreviewRevision) => void }> = [];
  const opening = vi.spyOn(api, 'openExplodedPreview').mockImplementation((_source, options) => new Promise(resolve => jobs.push({ signal: options!.signal!, resolve })));
  const bytes = vi.spyOn(api, 'diffPreviewFiles').mockImplementation((previous, current) => ({ previous, current,
    projectFiles: [], metadataFiles: [], unavailable: [], diagnostics: [], source: { status: 'unavailable', fidelity: 'bytes' } }));
  const comparing = vi.spyOn(api, 'compareExplodedPreviews').mockImplementation((previous, current) => ({ previous, current,
    subjects: [], metadataFiles: [], diagnostics: [] }));
  const container = document.createElement('div'), root = createRoot(container); document.body.append(container);
  const select = async (side: string, name: string) => {
    const input = container.querySelector<HTMLInputElement>(`input[aria-label="${side} preview folder"]`)!;
    const file = new File(['{}'], 'manifest.json'); Object.defineProperty(file, 'webkitRelativePath', { value: `${name}/manifest.json` });
    Object.defineProperty(input, 'files', { configurable: true, value: [file] });
    await act(async () => input.dispatchEvent(new Event('change', { bubbles: true })));
  };
  let mounted = true;
  try {
    await act(async () => root.render(<PreviewComparisonPanel />));
    await select('Previous', 'old.preview'); await select('Current', 'current.preview');
    expect(jobs).toHaveLength(2); expect(jobs[0].signal.aborted).toBe(false); expect(jobs[1].signal.aborted).toBe(false);
    await select('Previous', 'replacement.preview');
    expect(jobs[0].signal.aborted).toBe(true); expect(jobs[1].signal.aborted).toBe(false);
    const failed = { entries: [], parseResult: { success: false }, diagnostics: [{ path: 'missing.xml', code: 'MISSING_PREVIEW_ENTRY', message: 'Missing original' }] } as unknown as api.ExplodedPreviewRevision;
    const healthy = { entries: [], parseResult: { success: true }, diagnostics: [] } as unknown as api.ExplodedPreviewRevision;
    await act(async () => { jobs[2].resolve(failed); jobs[1].resolve(healthy); });
    expect(comparing).toHaveBeenLastCalledWith(failed, healthy, []);
    expect(container.textContent).toContain('missing.xml');
    await act(async () => jobs[0].resolve(healthy));
    expect(comparing).toHaveBeenLastCalledWith(failed, healthy, []);
    act(() => root.unmount()); mounted = false;
    expect(jobs[1].signal.aborted).toBe(true); expect(jobs[2].signal.aborted).toBe(true);
  } finally {
    if (mounted) act(() => root.unmount()); container.remove(); opening.mockRestore(); comparing.mockRestore(); bytes.mockRestore(); vi.unstubAllGlobals();
  }
});

it('reports supported controller-property edits from file subjects without comparison totals', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const input = (name: string) => ({ state: 'present' as const, source: `<RSLogix5000Content TargetName="${name}" TargetType="Controller"><Controller Name="${name}"><Programs/></Controller></RSLogix5000Content>` });
  const documentDiff = api.diffDocuments(input('Previous'), input('Current'));
  expect(documentDiff.typed?.controllerInfo.changes.some(change => change.property === 'name'
    && change.oldValue === 'Previous' && change.newValue === 'Current')).toBe(true);
  const revision = { entries: [], parseResult: { success: true }, diagnostics: [] } as unknown as api.ExplodedPreviewRevision;
  const opening = vi.spyOn(api, 'openExplodedPreview').mockResolvedValue(revision);
  const path = 'RSLogix5000Content/RSLogix5000Content.xml';
  const evidence = { state: 'captured' as const, sizeBytes: 0 };
  const bytes = vi.spyOn(api, 'diffPreviewFiles').mockImplementation((previous, current) => ({ previous, current,
    projectFiles: [{ path, kind: 'modified', previous: evidence, current: evidence }], metadataFiles: [], unavailable: [], diagnostics: [],
    source: { status: 'different', fidelity: 'bytes' } }));
  const comparing = vi.spyOn(api, 'compareExplodedPreviews').mockReturnValue({ previous: revision, current: revision,
    subjects: [{ ...documentDiff, file: { path, status: 'modified' }, state: 'changed',
      previous: { path, evidence, owners: [] }, current: { path, evidence, owners: [] },
      source: { status: 'different', fidelity: 'bytes' }, routines: [], entries: [] }], metadataFiles: [], diagnostics: [] });
  const container = document.createElement('div'), root = createRoot(container); document.body.append(container);
  try {
    await act(async () => root.render(<PreviewComparisonPanel />));
    for (const side of ['Previous', 'Current']) {
      const element = container.querySelector<HTMLInputElement>(`input[aria-label="${side} preview folder"]`)!;
      const file = new File(['{}'], 'manifest.json'); Object.defineProperty(file, 'webkitRelativePath', { value: `${side}.preview/manifest.json` });
      Object.defineProperty(element, 'files', { configurable: true, value: [file] });
      await act(async () => { element.dispatchEvent(new Event('change', { bubbles: true })); });
    }
    expect(container.textContent).toContain('Controller properties changed.');
    expect(container.textContent).not.toContain('No supported logic changes');
  } finally { act(() => root.unmount()); container.remove(); opening.mockRestore(); comparing.mockRestore(); bytes.mockRestore(); vi.unstubAllGlobals(); }
});
