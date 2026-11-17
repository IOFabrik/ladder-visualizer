import { describe, expect, it } from 'vitest';
import { alignSequence, exactSequenceAnchors, type SequencePair } from '../../src/diff/sequence-alignment';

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

describe('exact source anchors before the complete-chain optimization', () => {
  it.each([
    { previous: [], current: [], expected: [] },
    { previous: ['Old'], current: ['New'], expected: [] },
    { previous: ['Header', 'Old', ''], current: ['Header', 'New A', 'New B', ''], expected: [[0, 0], [2, 3]] },
    { previous: ['Old A', 'Shared', 'Old B'], current: ['New A', 'New B', 'Shared', 'New C'], expected: [[1, 2]] },
    { previous: ['A', 'B', 'C'], current: ['A', 'B', 'C'], expected: [[0, 0], [1, 1], [2, 2]] },
    { previous: ['Old', 'Old', 'Shared'], current: ['New', 'Shared', 'New'], expected: [[2, 1]] },
    { previous: ['Header', 'Old A', '', 'END_IF;', 'Old B', '', 'END_IF;', ''], current: ['Header', 'New A', 'New B', '', 'END_IF;', 'New C', '', 'END_IF;', ''], expected: [[0, 0], [2, 3], [3, 4], [5, 6], [6, 7], [7, 8]] },
    { previous: ['A', 'A'], current: ['A', 'A'], expected: [[0, 0], [1, 1]] },
    { previous: ['Old', 'A', 'A', 'Old'], current: ['New', 'New', 'A', 'A', 'New'], expected: [[1, 2], [2, 3]] },
    { previous: ['Header', 'Old A', '', 'END_IF;', 'Old B', '', 'END_IF;', ''],
      current: ['Header', 'New A', 'New B', '', 'END_IF;', 'New C', '', 'END_IF;', ''],
      expected: [[0, 0], [2, 3], [3, 4], [5, 6], [6, 7], [7, 8]] },
  ])('retains the complete unambiguous source chain $previous / $current', ({ previous, current, expected }) => {
    expect(exactSequenceAnchors(previous, current).map(pair => [pair.oldIndex, pair.newIndex])).toEqual(expected);
  });

  it('retains existing repeated and crossed-key choices', () => {
    expect(exactSequenceAnchors(['A', 'A'], ['A'])).toEqual([{ oldIndex: 0, newIndex: 0 }]);
    expect(exactSequenceAnchors(['A'], ['A', 'A'])).toEqual([{ oldIndex: 0, newIndex: 0 }]);
    expect(exactSequenceAnchors(['A', 'B'], ['B', 'A'])).toEqual([{ oldIndex: 1, newIndex: 0 }]);
    expect(exactSequenceAnchors(['A', 'B', 'A'], ['A', 'A', 'B'])).toEqual([{ oldIndex: 0, newIndex: 0 }, { oldIndex: 2, newIndex: 1 }]);
  });
});
