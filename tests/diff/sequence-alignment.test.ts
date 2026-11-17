import { describe, expect, it } from 'vitest';
import { alignSequence, type SequencePair } from '../../src/diff/sequence-alignment';

// These pairs characterize the existing callback engine before its uniform-cost fast path.
// With excess previous lines it removes the prefix; excess current lines follow the pairs.
const uniformPairs = (oldStart: number, oldLength: number, newStart: number, newLength: number): SequencePair[] => {
  const removed = Math.max(0, oldLength - newLength);
  return [
    ...Array.from({ length: removed }, (_, index) => ({ oldIndex: oldStart + index })),
    ...Array.from({ length: Math.min(oldLength, newLength) }, (_, index) => ({
      oldIndex: oldStart + removed + index, newIndex: newStart + index,
    })),
    ...Array.from({ length: Math.max(0, newLength - oldLength) }, (_, index) => ({ newIndex: newStart + oldLength + index })),
  ];
};

describe('existing uniform substitution alignment', () => {
  it.each(Array.from({ length: 81 }, (_, index) => [Math.floor(index / 9), index % 9]))(
    'retains exact tie order for previous length %i and current length %i', (oldLength, newLength) => {
      for (const [oldStart, newStart] of [[0, 0], [3, 11]]) {
        expect(alignSequence(oldStart, oldStart + oldLength, newStart, newStart + newLength, () => 1))
          .toEqual(uniformPairs(oldStart, oldLength, newStart, newLength));
        expect(alignSequence(oldStart, oldStart + oldLength, newStart, newStart + newLength, 1))
          .toEqual(uniformPairs(oldStart, oldLength, newStart, newLength));
      }
    },
  );
});
