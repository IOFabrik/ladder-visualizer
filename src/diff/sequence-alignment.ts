export interface SequencePair { oldIndex?: number; newIndex?: number }

/** Names and instructions in ladder text, for estimating how much of it an edit kept. */
export const logicTokens = (text: string): ReadonlySet<string> => new Set(text.match(/[\w.$:]+/g) ?? []);

/** Prefer a small logic edit over an unrelated removal and insertion. */
export function logicEditCost(oldTokens: ReadonlySet<string>, newTokens: ReadonlySet<string>): number {
  const common = [...oldTokens].filter(token => newTokens.has(token)).length;
  return Math.max(0.25, 1 - common / Math.max(1, oldTokens.size, newTokens.size));
}

/** Hirschberg alignment keeps score rows, rather than a table for the entire routine. */
export function alignSequence(
  oldStart: number, oldEnd: number, newStart: number, newEnd: number,
  cost: ((oldIndex: number, newIndex: number) => number) | 1,
): SequencePair[] {
  // A proven uniform substitution cost needs no score rows. Preserve the
  // callback engine's ties: remove excess old prefixes and append excess new lines.
  if (cost === 1) {
    const removed = Math.max(0, oldEnd - oldStart - (newEnd - newStart));
    return Array.from({ length: Math.max(oldEnd - oldStart, newEnd - newStart) }, (_, index) => {
      const oldIndex = oldStart + index, newIndex = newStart + index - removed;
      return index < removed ? { oldIndex } : oldIndex < oldEnd ? { oldIndex, newIndex } : { newIndex };
    });
  }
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
  const scoreRow = (start: number, end: number, reverse: boolean) => {
    const row = Float64Array.from({ length: newEnd - newStart + 1 }, (_, index) => index);
    for (let i = 0; i < end - start; i++) {
      let diagonal = row[0];
      row[0] = i + 1;
      for (let j = 1; j < row.length; j++) {
        const previous = row[j];
        row[j] = Math.min(previous + 1, row[j - 1] + 1, diagonal + cost(
          reverse ? end - i - 1 : start + i,
          reverse ? newEnd - j : newStart + j - 1));
        diagonal = previous;
      }
    }
    return row;
  };
  let forward = scoreRow(oldStart, middle, false), backward = scoreRow(middle, oldEnd, true);
  let split = 0, best = Infinity;
  for (let index = 0; index < forward.length; index++) {
    const value = forward[index] + backward[backward.length - index - 1];
    if (value < best) { best = value; split = index; }
  }
  // Release the score rows before descending into either half.
  forward = backward = new Float64Array(0);
  return prefix.concat(
    alignSequence(oldStart, middle, newStart, newStart + split, cost),
    alignSequence(middle, oldEnd, newStart + split, newEnd, cost));
}

/** Myers is fast for ordinary edits; cap its trace and retain the bounded-memory fallback. */
export function exactSequenceAnchors(oldKeys: string[], newKeys: string[]): Array<{ oldIndex: number; newIndex: number }> {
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
    (i, j) => oldKeys[i] === newKeys[j] ? 0 : Infinity).flatMap(pair =>
    pair.oldIndex === undefined || pair.newIndex === undefined ? []
      : [{ oldIndex: pair.oldIndex, newIndex: pair.newIndex }]);
}

