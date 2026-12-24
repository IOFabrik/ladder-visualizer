export interface SequencePair { oldIndex?: number; newIndex?: number }

/** Names and instructions in ladder text, for estimating how much of it an edit kept. */
export const logicTokens = (text: string): ReadonlySet<string> => new Set(text.match(/[\w.$:]+/g) ?? []);

/** The lowest logicEditCost of two texts that are not equal. */
export const minimumEditCost = 0.25;

/** Prefer a small logic edit over an unrelated removal and insertion. */
export function logicEditCost(oldTokens: ReadonlySet<string>, newTokens: ReadonlySet<string>): number {
  let common = 0;
  for (const token of oldTokens) if (newTokens.has(token)) common++;
  return Math.max(minimumEditCost, 1 - common / Math.max(1, oldTokens.size, newTokens.size));
}

/** In a long rewritten sequence, items are not paired when they moved further than this from their relative position. */
const maximumShift = 256;

/**
 * Pair two sequences at the lowest total cost. An addition or a removal costs 1.
 * `minimumCost` is the lowest cost of a pair. A correct value above 0 saves work and does not change the result.
 */
export function alignSequence(
  oldStart: number, oldEnd: number, newStart: number, newEnd: number,
  cost: ((oldIndex: number, newIndex: number) => number) | 1, minimumCost = 0, shiftLimit = maximumShift,
): SequencePair[] {
  const oldLength = oldEnd - oldStart, newLength = newEnd - newStart, unpaired = Math.abs(newLength - oldLength);
  // A proven uniform substitution cost needs no score rows. Preserve the
  // callback engine's ties: remove excess old prefixes and append excess new lines.
  if (cost === 1) {
    const removed = Math.max(0, oldLength - newLength);
    return Array.from({ length: Math.max(oldLength, newLength) }, (_, index) => {
      const oldIndex = oldStart + index, newIndex = newStart + index - removed;
      return index < removed ? { oldIndex } : oldIndex < oldEnd ? { oldIndex, newIndex } : { newIndex };
    });
  }
  // Each step of shift costs an addition and a removal, and saves at most one pair. The cost of
  // the best alignment near the direct path therefore limits how far the best one can shift.
  const paired = Math.min(oldLength, newLength), direct = Math.min(newStart - oldStart, newEnd - oldEnd);
  const near = scores(oldStart, oldEnd, newStart, newEnd, cost, direct - 8, direct + unpaired + 8)[newLength];
  const shift = Math.min(shiftLimit, 1 + Math.floor((near - unpaired - paired * minimumCost) / (2 - minimumCost)));
  return alignWithin(oldStart, oldEnd, newStart, newEnd, cost, direct - shift, direct + unpaired + shift);
}

/**
 * The lowest costs to align all old items with each prefix of the new items, or with each suffix in reverse.
 * The new position minus the old position stays from `lowest` to `highest`.
 */
function scores(
  oldStart: number, oldEnd: number, newStart: number, newEnd: number,
  cost: (oldIndex: number, newIndex: number) => number, lowest: number, highest: number, reverse = false,
): Float64Array {
  const row = new Float64Array(newEnd - newStart + 1).fill(Infinity);
  // The columns that row 0 allows. Each next row allows them one column later.
  const first = reverse ? newEnd - oldEnd - highest : oldStart - newStart + lowest;
  const last = reverse ? newEnd - oldEnd - lowest : oldStart - newStart + highest;
  for (let j = 0; j <= Math.min(last, row.length - 1); j++) row[j] = j;
  for (let i = 1; i <= oldEnd - oldStart; i++) {
    const from = Math.max(1, first + i), to = Math.min(row.length - 1, last + i);
    let diagonal = row[from - 1];
    row[from - 1] = first + i <= 0 ? i : Infinity;
    for (let j = from; j <= to; j++) {
      const previous = row[j];
      row[j] = Math.min(previous + 1, row[j - 1] + 1, diagonal + cost(
        reverse ? oldEnd - i : oldStart + i - 1,
        reverse ? newEnd - j : newStart + j - 1));
      diagonal = previous;
    }
  }
  return row;
}

/** Hirschberg alignment keeps score rows, not a table for the entire routine. */
function alignWithin(
  oldStart: number, oldEnd: number, newStart: number, newEnd: number,
  cost: (oldIndex: number, newIndex: number) => number, lowest: number, highest: number,
): SequencePair[] {
  const prefix: SequencePair[] = [];
  while (oldStart < oldEnd && newStart < newEnd && cost(oldStart, newStart) === 0) {
    prefix.push({ oldIndex: oldStart++, newIndex: newStart++ });
  }
  if (oldStart === oldEnd) return prefix.concat(Array.from({ length: newEnd - newStart },
    (_, index) => ({ newIndex: newStart + index })));
  if (newStart === newEnd) return prefix.concat(Array.from({ length: oldEnd - oldStart },
    (_, index) => ({ oldIndex: oldStart + index })));
  if (oldEnd - oldStart === 1) {
    let match: number | undefined, best = 2;
    for (let index = newStart; index < newEnd; index++) {
      const value = cost(oldStart, index);
      if (value < best) { best = value; match = index; }
    }
    if (match === undefined) prefix.push({ oldIndex: oldStart });
    for (let index = newStart; index < newEnd; index++) {
      prefix.push({ newIndex: index, oldIndex: index === match ? oldStart : undefined });
    }
    return prefix;
  }
  const middle = (oldStart + oldEnd) >>> 1;
  let forward = scores(oldStart, middle, newStart, newEnd, cost, lowest, highest);
  let backward = scores(middle, oldEnd, newStart, newEnd, cost, lowest, highest, true);
  let split = 0, best = Infinity;
  for (let index = 0; index < forward.length; index++) {
    const value = forward[index] + backward[backward.length - index - 1];
    if (value < best) { best = value; split = index; }
  }
  // Release the score rows before descending into either half.
  forward = backward = new Float64Array(0);
  return prefix.concat(
    alignWithin(oldStart, middle, newStart, newStart + split, cost, lowest, highest),
    alignWithin(middle, oldEnd, newStart + split, newEnd, cost, lowest, highest));
}

/** Myers is fast for ordinary edits; cap its trace and retain the bounded-memory fallback. */
export function exactSequenceAnchors(oldKeys: readonly string[], newKeys: readonly string[]): Array<{ oldIndex: number; newIndex: number }> {
  // Matching every shared occurrence reaches the multiset upper bound. Equal
  // multiplicities and increasing ordinal pairs make that complete chain forced.
  const positions = new Map<string, number[]>();
  newKeys.forEach((key, index) => {
    const occurrences = positions.get(key) ?? [];
    occurrences.push(index);
    positions.set(key, occurrences);
  });
  const used = new Map<string, number>();
  const complete: Array<{ oldIndex: number; newIndex: number }> = [];
  let previous = -1, proven = true;
  for (let oldIndex = 0; oldIndex < oldKeys.length; oldIndex++) {
    const key = oldKeys[oldIndex], occurrences = positions.get(key);
    if (!occurrences) continue;
    const ordinal = used.get(key) ?? 0, newIndex = occurrences[ordinal];
    if (newIndex === undefined || newIndex <= previous) { proven = false; break; }
    used.set(key, ordinal + 1);
    complete.push({ oldIndex, newIndex });
    previous = newIndex;
  }
  if (proven && [...used].every(([key, count]) => count === positions.get(key)!.length)) return complete;

  const trace: Int32Array[] = [];
  for (let depth = 0; depth <= oldKeys.length + newKeys.length; depth++) {
    if ((depth + 1) ** 2 > 1_000_000) break;
    const frontier = new Int32Array(2 * depth + 1).fill(-1);
    const previous = trace[depth - 1];
    for (let diagonal = -depth; diagonal <= depth; diagonal += 2) {
      const left = previous?.[diagonal + depth - 2] ?? -1;
      const right = previous?.[diagonal + depth] ?? -1;
      let x = depth === 0 ? 0 : diagonal === -depth || (diagonal !== depth && left < right)
        ? right : left + 1;
      let y = x - diagonal;
      while (x < oldKeys.length && y < newKeys.length && oldKeys[x] === newKeys[y]) { x++; y++; }
      frontier[diagonal + depth] = x;
      if (x < oldKeys.length || y < newKeys.length) continue;
      trace.push(frontier);
      const anchors: Array<{ oldIndex: number; newIndex: number }> = [];
      x = oldKeys.length; y = newKeys.length;
      for (let step = depth; step > 0; step--) {
        const k = x - y, row = trace[step - 1];
        const priorK = k === -step || (k !== step && (row[k + step - 2] ?? -1) < (row[k + step] ?? -1))
          ? k + 1 : k - 1;
        const priorX = row[priorK + step - 1], priorY = priorX - priorK;
        while (x > priorX && y > priorY) anchors.push({ oldIndex: --x, newIndex: --y });
        x = priorX; y = priorY;
      }
      while (x > 0 && y > 0) anchors.push({ oldIndex: --x, newIndex: --y });
      return anchors.reverse();
    }
    trace.push(frontier);
  }
  return alignSequence(0, oldKeys.length, 0, newKeys.length,
    (i, j) => oldKeys[i] === newKeys[j] ? 0 : Infinity, 0, Infinity).flatMap(pair =>
    pair.oldIndex === undefined || pair.newIndex === undefined ? []
      : [{ oldIndex: pair.oldIndex, newIndex: pair.newIndex }]);
}

