import { describe, expect, it, vi } from 'vitest';
import { exceedsSourceByteLimit } from '../../src/parsers/resource-guards';
import { parseIntegerList } from '../../src/parsers/l5x/values';

describe('exceedsSourceByteLimit', () => {
  it.each([['ASCII', 'abcd', 4], ['two bytes', 'éé', 4], ['three bytes', '語語', 6], ['a surrogate pair', '😀', 4]])('counts the bytes of %s text', (_name, text, bytes) => {
    for (const limit of [0, bytes - 1]) expect(exceedsSourceByteLimit(text, limit)).toBe(true);
    for (const limit of [bytes, bytes + 1, bytes * 3, Infinity]) expect(exceedsSourceByteLimit(text, limit)).toBe(false);
  });

  it('does not copy a source that is far below the limit', () => {
    const encode = vi.spyOn(TextEncoder.prototype, 'encode');
    try {
      expect(exceedsSourceByteLimit('<Tag/>', 1000)).toBe(false);
      expect(encode).not.toHaveBeenCalled();
    } finally { encode.mockRestore(); }
  });
});

it.each<[string | undefined, number[]]>([
  [undefined, []], ['', []], ['[7]', [7]], ['[007]', [7]], ['7', [7]], [' [7] ', [7]], ['[1,2]', [1, 2]], ['[1 2 3]', [1, 2, 3]],
  ['[-1]', []], ['[1.5]', []], ['[x]', []], ['[]', []], ['[9007199254740993]', []], ['[999999999999999]', [999999999999999]],
])('reads the list of integers %j', (text, expected) => {
  expect(parseIntegerList(text)).toEqual(expected);
});
