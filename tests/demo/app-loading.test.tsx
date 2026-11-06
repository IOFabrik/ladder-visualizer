// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import App from '../../demo/App';
import * as api from '../../src';

it('aborts the current folder opening signal when the demo unmounts', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const signals: AbortSignal[] = [];
  const opening = vi.spyOn(api, 'openExplodedPreview').mockImplementation((_source, options) => {
    signals.push(options!.signal!); return new Promise(() => {});
  });
  const container = document.createElement('div'), root = createRoot(container); document.body.append(container);
  let mounted = true;
  try {
    await act(async () => root.render(<App />));
    const input = container.querySelector<HTMLInputElement>('input[aria-label="Open preview folder"]');
    expect(input).not.toBeNull();
    const file = new File(['{}'], 'manifest.json'); Object.defineProperty(file, 'webkitRelativePath', { value: 'fixture.preview/manifest.json' });
    Object.defineProperty(input!, 'files', { configurable: true, value: [file] });
    await act(async () => { input!.dispatchEvent(new Event('change', { bubbles: true })); });
    expect(signals).toHaveLength(1); expect(signals[0].aborted).toBe(false);
    act(() => root.unmount()); mounted = false;
    expect(signals[0].aborted).toBe(true);
  } finally {
    if (mounted) act(() => root.unmount()); container.remove(); opening.mockRestore(); vi.unstubAllGlobals();
  }
});

it('cancels pending browse work on pair entry and both pair signals on a demo reset', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const signals: AbortSignal[] = [];
  const opening = vi.spyOn(api, 'openExplodedPreview').mockImplementation((_source, options) => {
    signals.push(options!.signal!); return new Promise(() => {});
  });
  const container = document.createElement('div'), root = createRoot(container); document.body.append(container);
  const select = async (label: string) => {
    const input = container.querySelector<HTMLInputElement>(`input[aria-label="${label}"]`)!;
    const file = new File(['{}'], 'manifest.json'); Object.defineProperty(file, 'webkitRelativePath', { value: 'fixture.preview/manifest.json' });
    Object.defineProperty(input, 'files', { configurable: true, value: [file] });
    await act(async () => { input.dispatchEvent(new Event('change', { bubbles: true })); });
  };
  try {
    await act(async () => root.render(<App />));
    await select('Open preview folder');
    expect(signals).toHaveLength(1); expect(signals[0].aborted).toBe(false);
    const button = (label: string) => Array.from(container.querySelectorAll('button')).find(item => item.textContent === label)!;
    await act(async () => button('Compare preview folders').click());
    expect(signals[0].aborted).toBe(true);
    await select('Previous preview folder'); await select('Current preview folder');
    expect(signals).toHaveLength(3); expect(signals[1].aborted).toBe(false); expect(signals[2].aborted).toBe(false);
    await act(async () => button('Load Demo').click());
    expect(signals[1].aborted).toBe(true); expect(signals[2].aborted).toBe(true);
    expect(container.querySelector('[aria-label="Preview comparison"]')).toBeNull();
    expect(container.textContent).toContain('Demo Data');
  } finally { act(() => root.unmount()); container.remove(); opening.mockRestore(); vi.unstubAllGlobals(); }
});
