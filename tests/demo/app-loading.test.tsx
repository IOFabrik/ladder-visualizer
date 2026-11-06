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
