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
  it('shows the exported rung number and selects the exact empty rung and index from its native keyboard-focusable number button', () => {
    const container = document.createElement('div'), root = createRoot(container), select = vi.fn();
    document.body.append(container);
    try {
      act(() => root.render(<VirtualizedLadderDiagram rungs={[rung]} width={800} height={300} onRungSelect={select} />));
      const button = container.querySelector<HTMLButtonElement>('button[aria-label="Select rung 7"]');
      expect(button).not.toBeNull(); expect(button!.type).toBe('button');
      expect(button!.textContent).toBe('7');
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
      expect(container.textContent).toContain('7');
    } finally { act(() => root.unmount()); }
  });
  it('gives a commented rung enough height beside a wider rung', () => {
    const container = document.createElement('div'), root = createRoot(container);
    const contact = (tag: string) => ({ mnemonic: 'XIC', category: 'input' as const, operands: [tag] });
    const wide = Array.from({ length: 12 }, (_, index) => contact(`VeryLongInputTagName${index}`));
    const rungs = [{ ...rung, comment: 'Check the guard before the drive starts. '.repeat(12) }, { ...rung, number: 8, elements: wide, instructions: wide }];
    try {
      act(() => root.render(<VirtualizedLadderDiagram rungs={rungs} width={400} height={900} />));
      const content = container.querySelector('.rung[data-rung-index="0"]')!, wire = content.querySelector('.rung-line line')!;
      expect(Number(content.closest('svg')!.getAttribute('height'))).toBeGreaterThan(Number(wire.getAttribute('y1')));
    } finally { act(() => root.unmount()); }
  });
});
