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

it.each([false, true])('bounds shared-header and trailing-blank work with repeated separators %s', repeated => {
  const capture = (side: 'Old' | 'New', length: number, headerNumber: number) => {
    const body = Array.from({ length }, (_, index) => ({ number: side === 'Old' ? 9000 - index : index + 40, text: `${side}_${index} := 1;` }));
    const separators = [{ number: 7, text: '' }, { number: 7, text: 'END_IF;' }];
    return [{ number: headerNumber, text: '// Shared header' },
      ...body.slice(0, 500), ...(repeated ? separators : []), ...body.slice(500),
      ...(repeated ? separators : []), { number: 3, text: '' }];
  };
  const previous = capture('Old', 1000, 80), current = capture('New', 1001, 30);
  const align = sequence.alignSequence, anchors = sequence.exactSequenceAnchors;
  let costCalls = 0, keyReads = 0;
  const alignSpy = vi.spyOn(sequence, 'alignSequence').mockImplementation((oldStart, oldEnd, newStart, newEnd, cost) =>
    align(oldStart, oldEnd, newStart, newEnd, typeof cost === 'function' ? (oldIndex, newIndex) => {
      costCalls++;
      return cost(oldIndex, newIndex);
    } : cost));
  const observed = (keys: string[]) => new Proxy(keys, { get(target, key, receiver) {
    if (typeof key === 'string' && /^(0|[1-9]\d*)$/.test(key)) keyReads++;
    return Reflect.get(target, key, receiver);
  } });
  const anchorSpy = vi.spyOn(sequence, 'exactSequenceAnchors').mockImplementation((oldKeys, newKeys) =>
    anchors(observed(oldKeys), observed(newKeys)));
  try {
    const root = document.createElement('div');
    root.innerHTML = renderToStaticMarkup(createElement(StructuredTextComparison, { previous, current }));
    for (const [side, source] of [['previous', previous], ['current', current]] as const) {
      expect([...root.querySelectorAll(`[data-side="${side}"] code`)].map(code => ({
        number: Number(code.getAttribute('data-line-number')), text: code.textContent,
      }))).toEqual(source);
    }
    console.log(JSON.stringify({ case: 'shared-header-trailing-blank', repeated, keyReads, costCalls }));
    expect(keyReads).toBeLessThanOrEqual(12 * (previous.length + current.length));
    expect(costCalls).toBeLessThanOrEqual(4 * (previous.length + current.length));
  } finally {
    alignSpy.mockRestore();
    anchorSpy.mockRestore();
  }
});
