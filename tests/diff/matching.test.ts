import { describe, it, expect } from 'vitest';
import { matchByKey, diffProperties, valuesEqual } from '../../src/diff/matching';

describe('matchByKey', () => {
  it('reserves duplicate matches by source rather than nested RLL bindings and categories', () => {
    const record = (raw: string, metadata: string) => ({
      name: 'Duplicate', rungs: [{ raw, elements: [], instructions: [{
        mnemonic: 'XIC', operands: [raw], category: metadata,
        binding: { display: metadata },
      }], diagnostics: [{ detail: metadata }] }],
    });
    const older = [record('First', 'old'), record('Second', 'old')];
    const newer = [record('Second', 'new'), record('First', 'new')];
    const result = matchByKey(older, newer, item => item.name);
    expect(result.matched[0].oldItem).toBe(older[1]);
    expect(result.matched[1].oldItem).toBe(older[0]);
    // General value comparisons still compare metadata when explicitly requested.
    expect(valuesEqual(older[0], newer[1])).toBe(false);
  });

  it('preserves multiplicity and leaves edited duplicate residuals uncertain', () => {
    const oldItems = [{ name: 'X', value: 1 }, { name: 'Y', value: 9 }, { name: 'X', value: 2 }];
    const newItems = [{ name: 'X', value: 3 }, { name: 'Y', value: 9 }, { name: 'X', value: 1 }];
    expect(matchByKey(oldItems, newItems, (item) => item.name)).toEqual({
      added: [], removed: [], matched: [
        { oldItem: oldItems[1], newItem: newItems[1] },
        { oldItem: oldItems[0], newItem: newItems[2] },
      ], uncertain: [{ key: 'X', reason: 'duplicate-key', oldItems: [oldItems[2]], newItems: [newItems[0]] }],
    });
    const repeated = { name: 'X', value: 1 };
    const fewer = matchByKey([repeated, repeated], [repeated], (item) => item.name);
    expect(fewer.removed).toEqual([]);
    expect(fewer.uncertain).toEqual([{ key: 'X', reason: 'duplicate-key', oldItems: [repeated, repeated], newItems: [repeated] }]);
    const more = matchByKey([repeated], [repeated, repeated], (item) => item.name);
    expect(more.added).toEqual([]);
    expect(more.uncertain).toEqual([{ key: 'X', reason: 'duplicate-key', oldItems: [repeated], newItems: [repeated, repeated] }]);
  });

  it('should identify added items', () => {
    const oldItems = [{ name: 'A' }, { name: 'B' }];
    const newItems = [{ name: 'A' }, { name: 'B' }, { name: 'C' }];

    const result = matchByKey(oldItems, newItems, (i) => i.name);

    expect(result.added).toHaveLength(1);
    expect(result.added[0].name).toBe('C');
    expect(result.removed).toHaveLength(0);
    expect(result.matched).toHaveLength(2);
  });

  it('should identify removed items', () => {
    const oldItems = [{ name: 'A' }, { name: 'B' }, { name: 'C' }];
    const newItems = [{ name: 'A' }];

    const result = matchByKey(oldItems, newItems, (i) => i.name);

    expect(result.added).toHaveLength(0);
    expect(result.removed).toHaveLength(2);
    expect(result.removed.map((r) => r.name)).toEqual(['B', 'C']);
    expect(result.matched).toHaveLength(1);
    expect(result.matched[0].oldItem.name).toBe('A');
  });

  it('should handle both added and removed simultaneously', () => {
    const oldItems = [{ name: 'A' }, { name: 'B' }];
    const newItems = [{ name: 'B' }, { name: 'C' }];

    const result = matchByKey(oldItems, newItems, (i) => i.name);

    expect(result.added).toHaveLength(1);
    expect(result.added[0].name).toBe('C');
    expect(result.removed).toHaveLength(1);
    expect(result.removed[0].name).toBe('A');
    expect(result.matched).toHaveLength(1);
    expect(result.matched[0].oldItem.name).toBe('B');
  });

  it('should match correctly with identical arrays', () => {
    const items = [{ name: 'X' }, { name: 'Y' }, { name: 'Z' }];

    const result = matchByKey(items, [...items], (i) => i.name);

    expect(result.added).toHaveLength(0);
    expect(result.removed).toHaveLength(0);
    expect(result.matched).toHaveLength(3);
  });

  it('should handle empty arrays', () => {
    const result = matchByKey([], [], (i: { name: string }) => i.name);

    expect(result.added).toHaveLength(0);
    expect(result.removed).toHaveLength(0);
    expect(result.matched).toHaveLength(0);
  });

  it('should handle old empty, new has items', () => {
    const newItems = [{ name: 'A' }];
    const result = matchByKey([], newItems, (i: { name: string }) => i.name);

    expect(result.added).toHaveLength(1);
    expect(result.removed).toHaveLength(0);
    expect(result.matched).toHaveLength(0);
  });

  it('should handle new empty, old has items', () => {
    const oldItems = [{ name: 'A' }];
    const result = matchByKey(oldItems, [], (i: { name: string }) => i.name);

    expect(result.added).toHaveLength(0);
    expect(result.removed).toHaveLength(1);
    expect(result.matched).toHaveLength(0);
  });
});

describe('valuesEqual', () => {
  it('ignores object key order at every depth', () => {
    expect(valuesEqual(
      { data: [{ kind: 'axis', attributes: { a: '1', b: '2' } }] },
      { data: [{ attributes: { b: '2', a: '1' }, kind: 'axis' }] },
    )).toBe(true);
  });

  it('still detects array order, object keys, and value changes', () => {
    expect(valuesEqual([{ a: 1 }, { b: 2 }], [{ b: 2 }, { a: 1 }])).toBe(false);
    expect(valuesEqual({ a: 1 }, { b: 1 })).toBe(false);
    expect(valuesEqual({ a: 1, b: 2 }, { b: 3, a: 1 })).toBe(false);
  });

  it('retains equality for omitted optional JSON fields', () => {
    expect(valuesEqual({ a: 1, optional: undefined }, { a: 1 })).toBe(true);
  });

  it('should return true for identical primitives', () => {
    expect(valuesEqual(1, 1)).toBe(true);
    expect(valuesEqual('hello', 'hello')).toBe(true);
    expect(valuesEqual(true, true)).toBe(true);
  });

  it('should return false for different primitives', () => {
    expect(valuesEqual(1, 2)).toBe(false);
    expect(valuesEqual('a', 'b')).toBe(false);
  });

  it('should handle null/undefined', () => {
    expect(valuesEqual(null, null)).toBe(true);
    expect(valuesEqual(undefined, undefined)).toBe(true);
    expect(valuesEqual(null, undefined)).toBe(true);
    expect(valuesEqual(null, 'value')).toBe(false);
  });

  it('should compare Date objects', () => {
    const d1 = new Date('2025-01-01');
    const d2 = new Date('2025-01-01');
    const d3 = new Date('2025-06-15');

    expect(valuesEqual(d1, d2)).toBe(true);
    expect(valuesEqual(d1, d3)).toBe(false);
  });

  it('should deep compare objects and arrays', () => {
    expect(valuesEqual({ a: 1, b: 2 }, { a: 1, b: 2 })).toBe(true);
    expect(valuesEqual({ a: 1, b: 2 }, { a: 1, b: 3 })).toBe(false);
    expect(valuesEqual([1, 2, 3], [1, 2, 3])).toBe(true);
    expect(valuesEqual([1, 2], [1, 2, 3])).toBe(false);
  });
});

describe('diffProperties', () => {
  it('should detect changed properties', () => {
    const old = { name: 'A', value: 10, desc: 'old' } as Record<string, unknown>;
    const nu = { name: 'A', value: 20, desc: 'new' } as Record<string, unknown>;

    const changes = diffProperties(old, nu, ['name', 'value', 'desc']);

    expect(changes).toHaveLength(2);
    expect(changes[0]).toEqual({ property: 'value', oldValue: 10, newValue: 20 });
    expect(changes[1]).toEqual({ property: 'desc', oldValue: 'old', newValue: 'new' });
  });

  it('should return empty array when nothing changed', () => {
    const obj = { name: 'A', value: 10 } as Record<string, unknown>;
    const changes = diffProperties(obj, { ...obj }, ['name', 'value']);

    expect(changes).toHaveLength(0);
  });

  it('should detect undefined to value change', () => {
    const old = { name: 'A' } as Record<string, unknown>;
    const nu = { name: 'A', description: 'new desc' } as Record<string, unknown>;

    const changes = diffProperties(old, nu, ['description']);

    expect(changes).toHaveLength(1);
    expect(changes[0].oldValue).toBeUndefined();
    expect(changes[0].newValue).toBe('new desc');
  });
});

describe('valuesEqual', () => {
  const date = (time: number) => new Date(time);
  it.each<[string, unknown, unknown, boolean]>([
    ['the same fields in another order', { a: 1, b: { c: 2, d: 3 } }, { b: { d: 3, c: 2 }, a: 1 }, true],
    ['a changed value deep inside', { a: [{ b: [1, 2] }] }, { a: [{ b: [1, 3] }] }, false],
    ['an undefined field and no field', { a: 1, b: undefined }, { a: 1 }, true],
    ['a null field and no field', { a: 1, b: null }, { a: 1 }, false],
    ['two different fields that are both undefined', { a: undefined }, { b: undefined }, true],
    ['a field that every object inherits', { constructor: 'a' }, { toString: 'a' }, false],
    ['a list and an object without fields', [], {}, false],
    ['the same items in another order', [1, 2], [2, 1], false],
    ['a longer list', [1], [1, undefined], false],
    ['two values that are not numbers', { a: NaN }, { a: NaN }, true],
    ['infinity and its opposite', { a: Infinity }, { a: -Infinity }, false],
    ['zero and negative zero', { a: 0 }, { a: -0 }, true],
    ['the same time', { a: date(5) }, { a: date(5) }, true],
    ['another time', { a: date(5) }, { a: date(6) }, false],
    ['a time and an object without fields', { a: date(5) }, { a: {} }, false],
    ['a number and its text', { a: 1 }, { a: '1' }, false],
    ['nothing and an undefined value', null, undefined, true],
    ['nothing and an object', null, {}, false],
  ])('compares %s', (_name, left, right, equal) => {
    expect(valuesEqual(left, right)).toBe(equal);
    expect(valuesEqual(right, left)).toBe(equal);
  });
});
