// @vitest-environment jsdom

import { createElement, type ComponentType } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import * as publicAPI from '../../src';
import type { STLine } from '../../src/types';

interface ComparisonProps { previous?: readonly STLine[]; current?: readonly STLine[]; className?: string }
const lines = (...texts: string[]): STLine[] => texts.map((text, number) => ({ number, text }));
function render(previous?: readonly STLine[], current?: readonly STLine[]) {
  const component = (publicAPI as unknown as { StructuredTextComparison?: ComponentType<ComparisonProps> }).StructuredTextComparison;
  expect(component, 'The public package exposes the shared ST comparison renderer').toBeTypeOf('function');
  const root = document.createElement('div');
  root.innerHTML = renderToStaticMarkup(createElement(component!, { previous, current, className: 'consumer-class' }));
  return root;
}
const rows = (root: ParentNode) => [...root.querySelectorAll<HTMLTableRowElement>('tbody tr[data-change]')];
const sideCode = (root: ParentNode, side: 'previous' | 'current', number: number) =>
  root.querySelector<HTMLElement>(`[data-side="${side}"] code[data-line-number="${number}"]`)!;

describe('public Structured Text comparison', () => {
  it('aligns inserted, edited and removed lines without renumbering the retained source', () => {
    const previous = [{ number: 8, text: 'Start := TRUE;' }, { number: 20, text: 'Old := 1;' }, { number: 21, text: 'Anchor();' }, { number: 42, text: 'Remove();' }];
    const current = [{ number: 3, text: 'Start := TRUE;' }, { number: 7, text: 'New := 2;' }, { number: 9, text: 'Anchor();' }, { number: 12, text: 'Remove();' }, { number: 50, text: 'Added();' }];
    const root = render(previous, current);
    expect(root.querySelector('table')?.getAttribute('aria-label')).toBe('Structured Text comparison');
    expect(root.querySelector('.st-comparison')?.classList.contains('consumer-class')).toBe(true);
    expect(rows(root).map(row => row.dataset.change)).toEqual(['unchanged', 'modified', 'unchanged', 'unchanged', 'added']);
    expect(sideCode(root, 'previous', 20).textContent).toBe('Old := 1;');
    expect(sideCode(root, 'current', 7).textContent).toBe('New := 2;');
    expect(sideCode(root, 'current', 50).closest('tr')?.dataset.change).toBe('added');
    const reverse = render(current, previous);
    expect(sideCode(reverse, 'previous', 50).closest('tr')?.dataset.change).toBe('removed');
  });

  it('does not mark a line that differs only in the case of names', () => {
    const previous = lines('Count := 1; // One', "Text := 'on';", '(* Pump', 'on *)', 'Old();');
    const current = lines('COUNT := 1; // One', "Text := 'ON';", '(* Pump', 'ON *)', 'New();');
    expect(rows(render(previous, current)).map(row => row.dataset.change)).toEqual(['unchanged', 'modified', 'unchanged', 'modified', 'modified']);
  });

  it('preserves captured source order even when source numbers repeat or decrease', () => {
    const previous = Object.freeze([Object.freeze({ number: 90, text: 'First();' }), Object.freeze({ number: 4, text: 'Second();' }), Object.freeze({ number: 4, text: 'Third();' })]);
    const root = render(previous, previous);
    expect([...root.querySelectorAll('[data-side="previous"] code')].map(code => code.textContent)).toEqual(['First();', 'Second();', 'Third();']);
    expect([...root.querySelectorAll('[data-side="previous"] code')].map(code => code.getAttribute('data-line-number'))).toEqual(['90', '4', '4']);
  });

  it.each([
    ['(* opens', 'closes *)'],
    ['/* opens', 'closes */'],
  ])('carries the complete %s comment through unchanged and changed regions independently', (open, close) => {
    const previous = lines(open, 'same words', 'removed comment', close + ' IF Ready THEN', 'Done := TRUE;');
    const current = lines('// no block', 'same words', 'added code', 'IF Ready THEN', 'Done := TRUE;');
    const root = render(previous, current);
    expect(sideCode(root, 'previous', 1).querySelector('.st-comment')?.textContent).toBe('same words');
    expect(sideCode(root, 'current', 1).querySelector('.st-comment')).toBeNull();
    expect(sideCode(root, 'previous', 3).querySelector('.st-comment')?.textContent).toBe(close);
    expect([...sideCode(root, 'previous', 3).querySelectorAll('.st-keyword')].map(span => span.textContent)).toEqual(['IF', 'THEN']);
    expect(sideCode(root, 'current', 4).querySelector('.st-keyword')?.textContent).toBe('TRUE');
  });

  it('keeps a multiline comment open when the other delimiter closes', () => {
    const source = lines('/* start', '*) still comment', '*/ IF Ready THEN');
    const root = render(source, source);
    expect(sideCode(root, 'current', 1).querySelector('.st-comment')?.textContent).toBe('*) still comment');
    expect([...sideCode(root, 'current', 2).querySelectorAll('.st-keyword')].map(span => span.textContent)).toEqual(['IF', 'THEN']);
  });

  it('does not treat comment markers inside strings or line comments as block state', () => {
    const source = lines("Text := '/* literal */ (* literal *)';", '// /* remains a line comment', 'IF Ready THEN');
    const root = render(source, source);
    expect(sideCode(root, 'previous', 0).querySelector('.st-string')?.textContent).toBe("'/* literal */ (* literal *)'");
    expect(sideCode(root, 'previous', 0).querySelector('.st-comment')).toBeNull();
    expect([...sideCode(root, 'previous', 2).querySelectorAll('.st-keyword')].map(span => span.textContent)).toEqual(['IF', 'THEN']);
  });

  it.each([
    "'It$'s /* literal text'",
    "'It$'s (* literal text'",
    "'Price $$$'quoted /* literal text'",
    "'Hex $27 /* literal text'",
  ])('keeps Logix escapes inside the exact string token %s', literal => {
    const source = lines(`Message := ${literal};`, 'IF Ready THEN');
    const root = render(source, source);
    for (const side of ['previous', 'current'] as const) {
      const first = sideCode(root, side, 0), next = sideCode(root, side, 1);
      expect(first.textContent).toBe(source[0].text);
      expect(first.querySelector('.st-string')?.textContent).toBe(literal);
      expect(first.querySelector('.st-comment')).toBeNull();
      expect(next.querySelector('.st-comment')).toBeNull();
      expect([...next.querySelectorAll('.st-keyword')].map(span => span.textContent)).toEqual(['IF', 'THEN']);
    }
  });

  it.each(["Message := 'Price $$'; /* actual comment", "Path := 'C:\\'; /* actual comment"])(
    'closes a Logix string before the actual comment in %s', text => {
      const source = lines(text, 'still comment */ IF Ready THEN');
      const root = render(source, source);
      expect(sideCode(root, 'previous', 0).querySelector('.st-comment')?.textContent).toBe('/* actual comment');
      expect(sideCode(root, 'previous', 1).querySelector('.st-comment')?.textContent).toBe('still comment */');
      expect([...sideCode(root, 'previous', 1).querySelectorAll('.st-keyword')].map(span => span.textContent)).toEqual(['IF', 'THEN']);
    },
  );

  it('retains blank lines, tabs, spaces and the final empty line without inserting source characters', () => {
    const previous = [{ number: 10, text: '\tIF  Ready THEN' }, { number: 11, text: '' }, { number: 12, text: '  END_IF;' }, { number: 13, text: '' }];
    const current = previous.slice(0, -1);
    const root = render(previous, current);
    expect([...root.querySelectorAll('[data-side="previous"] code')].map(code => code.textContent)).toEqual(previous.map(line => line.text));
    expect(sideCode(root, 'previous', 13).closest('tr')?.dataset.change).toBe('removed');
    expect(sideCode(root, 'previous', 11).textContent).toBe('');
    expect(root.querySelector('[data-side="current"] code[data-line-number="13"]')).toBeNull();
  });

  it('distinguishes a captured empty body from an absent counterpart', () => {
    const empty = render([], []);
    expect(rows(empty)).toEqual([]);
    expect(empty.textContent).toContain('Empty Structured Text');
    expect(empty.textContent).not.toContain('Not present');
    const added = render(undefined, lines('Value := 0;'));
    expect(added.textContent).toContain('Not present');
    expect(rows(added).map(row => row.dataset.change)).toEqual(['added']);
    const removed = render(lines('Value := 0;'), undefined);
    expect(rows(removed).map(row => row.dataset.change)).toEqual(['removed']);
  });

  it('keeps an explicit empty source line distinct from a body with no lines', () => {
    const root = render([], [{ number: 17, text: '' }]);
    expect(rows(root).map(row => row.dataset.change)).toEqual(['added']);
    expect(sideCode(root, 'current', 17).textContent).toBe('');
    expect(root.querySelector('[data-side="previous"] code')).toBeNull();
  });

  it('retains every repeated source line on each side', () => {
    const root = render(lines('Same();', 'Same();'), lines('Same();', 'Same();', 'Same();'));
    expect(root.querySelectorAll('[data-side="previous"] code')).toHaveLength(2);
    expect(root.querySelectorAll('[data-side="current"] code')).toHaveLength(3);
    expect(rows(root).map(row => row.dataset.change)).toEqual(['unchanged', 'unchanged', 'added']);
  });
});
