// @vitest-environment jsdom
import { act } from 'react';
import { JSDOM } from 'jsdom';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ChangeCountBadge } from '../../src/components/comparison/ChangeCountBadge';
import { ComparisonPropertyGrid } from '../../src/components/comparison/ComparisonPropertyGrid';
import { ComparisonSequence } from '../../src/components/comparison/ComparisonSequence';

function documentFor(element: React.ReactElement): Document {
  return new JSDOM(renderToStaticMarkup(element)).window.document;
}

describe('comparison Inspector components', () => {
  it('renders engine property values in accessible Field, Previous version, and Current version columns', () => {
    const document = documentFor(<ComparisonPropertyGrid rows={[
      { property: 'disabled', label: 'Disabled', oldValue: false, newValue: true },
      { property: 'priority', oldValue: 0, newValue: 2 },
      { property: 'description', oldValue: '', newValue: undefined },
    ]} />);

    expect([...document.querySelectorAll('thead th')].map(cell => cell.textContent)).toEqual([
      'Field', 'Previous version', 'Current version',
    ]);
    expect(document.querySelector('table')?.getAttribute('aria-label')).toBe('Property comparison');
    expect([...document.querySelectorAll('tbody th')].map(cell => cell.getAttribute('scope'))).toEqual(['row', 'row', 'row']);
    expect([...document.querySelectorAll('tbody td')].map(cell => cell.textContent)).toEqual([
      'false', 'true', '0', '2', '""', 'Not exported',
    ]);
    expect(document.querySelector('[title="Empty string"]')).not.toBeNull();
  });

  it('distinguishes absent entities, missing exported fields, unavailable data, and null', () => {
    const document = documentFor(<ComparisonPropertyGrid rows={[
      { property: 'new item', oldValue: undefined, newValue: 0, oldState: 'not-present' },
      { property: 'optional field', oldValue: undefined, newValue: false },
      { property: 'partial data', oldValue: 'context', newValue: undefined, newState: 'unavailable' },
      { property: 'explicit null', oldValue: null, newValue: '' },
    ]} />);

    expect([...document.querySelectorAll('tbody td')].map(cell => cell.textContent)).toEqual([
      'Not present', '0', 'Not exported', 'false', 'context', 'Unavailable', 'null', '""',
    ]);
  });

  it('uses the supplied change classification without comparing values', () => {
    const document = documentFor(<ComparisonPropertyGrid rows={[
      { property: 'engine change', oldValue: 'same', newValue: 'same' },
      { property: 'caller context', oldValue: 'before', newValue: 'after', unchanged: true },
    ]} />);

    expect([...document.querySelectorAll('tbody tr')].map(row => row.getAttribute('data-change'))).toEqual(['modified', 'unchanged']);
  });

  it('presents nested named fields as definitions and retains sequence order', () => {
    const document = documentFor(<ComparisonPropertyGrid rows={[
      { property: 'ports', oldValue: [{ name: 'Port2', enabled: false }, { name: 'Port1', address: '' }], newValue: [] },
    ]} />);

    expect([...document.querySelectorAll('dt')].map(field => field.textContent)).toEqual(['name', 'enabled', 'name', 'address']);
    expect([...document.querySelectorAll('dd')].map(field => field.textContent)).toEqual(['Port2', 'false', 'Port1', '""']);
    expect(document.querySelector('tbody td:last-child')?.textContent).toBe('No entries');
  });

  it('passes supplied values to custom renderers without hiding false or zero', () => {
    const document = documentFor(<ComparisonPropertyGrid rows={[
      { property: 'enabled', oldValue: false, newValue: 0 },
      { property: 'missing', oldValue: undefined, newValue: undefined, newState: 'unavailable' },
    ]} renderValue={(value, row, side) => <span>{row.property} {side} {String(value)}</span>} />);

    expect([...document.querySelectorAll('tbody td')].map(cell => cell.textContent)).toEqual([
      'enabled old false', 'enabled new 0', 'Not exported', 'Unavailable',
    ]);
  });

  it('renders large nested defaults in groups of 50 and reveals the remaining entries on request', () => {
    const container = document.createElement('div');
    const root = createRoot(container);
    const previousActEnvironment = globalThis.IS_REACT_ACT_ENVIRONMENT;
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    try {
      act(() => root.render(<ComparisonPropertyGrid rows={[
        { property: 'defaultData', oldValue: undefined, newValue: { elements: Array.from({ length: 125 }, (_, index) => `Value ${index}`) } },
      ]} />));
      expect(container.querySelectorAll('li')).toHaveLength(50);
      expect(container.textContent).toContain('Showing 50 of 125');
      expect(container.textContent).not.toContain('Value 50');
      act(() => container.querySelector('button')!.click());
      expect(container.querySelectorAll('li')).toHaveLength(100);
      expect(container.textContent).toContain('Showing 100 of 125');
      act(() => container.querySelector('button')!.click());
      expect(container.querySelectorAll('li')).toHaveLength(125);
      expect(container.textContent).toContain('Showing 125 of 125');
      expect(container.querySelector('button')).toBeNull();
    } finally {
      act(() => root.unmount());
      globalThis.IS_REACT_ACT_ENVIRONMENT = previousActEnvironment;
    }
  });

  it('shows both ordered sequences without sorting or pairing their entries', () => {
    const document = documentFor(<ComparisonSequence label="Scheduled programs" oldItems={['Z', 'A', 'Z']}
      newItems={['A', 'Z']} renderItem={(item, index, side) => `${index + 1}. ${side} ${item}`} />);

    expect(document.querySelector('table')?.getAttribute('aria-label')).toBe('Scheduled programs');
    expect([...document.querySelectorAll('td:first-child li')].map(item => item.textContent)).toEqual(['1. old Z', '2. old A', '3. old Z']);
    expect([...document.querySelectorAll('td:last-child li')].map(item => item.textContent)).toEqual(['1. new A', '2. new Z']);
  });

  it('keeps empty sequences distinct from not exported, not present, and unavailable sequences', () => {
    const document = documentFor(<div>
      <ComparisonSequence label="Empty and unexported" oldItems={[]} renderItem={String} />
      <ComparisonSequence label="Absent and unavailable" oldState="not-present" newState="unavailable" renderItem={String} />
    </div>);

    expect([...document.querySelectorAll('td')].map(cell => cell.textContent)).toEqual([
      'No entries', 'Not exported', 'Not present', 'Unavailable',
    ]);
  });

  it('hides zero counts and shows only the number with an accessible description', () => {
    expect(renderToStaticMarkup(<ChangeCountBadge count={0} label="changed tasks" />)).toBe('');
    const document = documentFor(<ChangeCountBadge count={12} label="changed tasks" />);
    const badge = document.querySelector('span');
    expect(badge?.textContent).toBe('12');
    expect(badge?.getAttribute('title')).toBe('12 changed tasks');
    expect(badge?.getAttribute('aria-label')).toBe('12 changed tasks');
    expect(badge?.getAttribute('role')).toBe('img');
    expect(badge?.style.borderRadius).toBe('50%');
    expect(badge?.style.width).toBe(badge?.style.height);
  });
});
