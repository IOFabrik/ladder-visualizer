// @vitest-environment jsdom

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { StructuredTextComparison } from '../../src';
import * as sequence from '../../src/diff/sequence-alignment';

it('bounds alignment work for disjoint accepted ST bodies and retains every source occurrence', () => {
  const previous = Array.from({ length: 1000 }, (_, index) => ({ number: 9000 - index, text: `Old_${index} := 1;` }));
  const current = Array.from({ length: 1001 }, (_, index) => ({ number: index + 40, text: `New_${index} := 2;` }));
  const original = sequence.alignSequence;
  let costCalls = 0;
  const spy = vi.spyOn(sequence, 'alignSequence').mockImplementation((oldStart, oldEnd, newStart, newEnd, cost) =>
    original(oldStart, oldEnd, newStart, newEnd, typeof cost === 'function' ? (oldIndex, newIndex) => {
      costCalls++;
      return cost(oldIndex, newIndex);
    } : cost));
  try {
    const root = document.createElement('div');
    root.innerHTML = renderToStaticMarkup(createElement(StructuredTextComparison, { previous, current }));
    for (const [side, source] of [['previous', previous], ['current', current]] as const) {
      expect([...root.querySelectorAll(`[data-side="${side}"] code`)].map(code => ({
        number: Number(code.getAttribute('data-line-number')), text: code.textContent,
      }))).toEqual(source);
    }
    expect(spy).toHaveBeenCalled();
    expect(costCalls).toBeLessThanOrEqual(4 * (previous.length + current.length));
  } finally {
    spy.mockRestore();
  }
});
