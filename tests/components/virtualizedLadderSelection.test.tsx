// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { VirtualizedLadderDiagram } from '../../src';
import type { NormalizedRung } from '../../src';

const rung: NormalizedRung = { number: 7, type: 'N', raw: '', comment: 'Empty original rung', elements: [], instructions: [], branches: [] };
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
});
afterEach(() => { vi.unstubAllGlobals(); });
describe('optional accessible rung selection', () => {
  it('selects the exact empty rung and rendered index from its native keyboard-focusable number button', () => {
    const container = document.createElement('div'), root = createRoot(container), select = vi.fn();
    document.body.append(container);
    try {
      act(() => root.render(<VirtualizedLadderDiagram rungs={[rung]} width={800} height={300} onRungSelect={select} />));
      const button = container.querySelector<HTMLButtonElement>('button[aria-label="Select rung 0"]');
      expect(button).not.toBeNull(); expect(button!.type).toBe('button');
      act(() => button!.click());
      expect(select).toHaveBeenCalledExactlyOnceWith(rung, 0);
      expect(container.textContent).toContain('Empty original rung');
    } finally { act(() => root.unmount()); container.remove(); }
  });
  it('preserves existing noninteractive number cells when there is no selection callback', () => {
    const container = document.createElement('div'), root = createRoot(container);
    try {
      act(() => root.render(<VirtualizedLadderDiagram rungs={[rung]} width={800} height={300} />));
      expect(container.querySelector('[aria-label^="Select rung"]')).toBeNull();
      expect(container.textContent).toContain('0');
    } finally { act(() => root.unmount()); }
  });
});
