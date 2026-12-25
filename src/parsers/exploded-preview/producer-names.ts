/**
 * Pinned producer uses .NET StringComparer.OrdinalIgnoreCase on base filenames.
 * Match its simple scalar casing, without locale sorting, normalization or expansions.
 * Corrections below match .NET 10.0.12's Unicode tables against Node 22/Unicode 17;
 * new Unicode casing versions need the native differential repeated before changing this policy.
 */
function ordinalKey(value: string): number[] {
  const key: number[] = [];
  for (const scalar of value) {
    const point = scalar.codePointAt(0)!;
    if (point === 0x131 || point === 0x17f || point === 0xa7cf || point === 0xa7d3 || point === 0xa7d5
      || (point >= 0x16ebb && point <= 0x16ed3)) { key.push(point); continue; }
    if ((point >= 0x1f80 && point <= 0x1f87) || (point >= 0x1f90 && point <= 0x1f97)
      || (point >= 0x1fa0 && point <= 0x1fa7)) { key.push(point + 8); continue; }
    if (point === 0x1fb3 || point === 0x1fc3 || point === 0x1ff3) { key.push(point + 9); continue; }
    const upper = scalar.toUpperCase();
    key.push([...upper].length === 1 ? upper.codePointAt(0)! : point);
  }
  return key;
}
export function compareProducerNames(left: string, right: string): number {
  return compareKeys(ordinalKey(left), ordinalKey(right));
}
function compareKeys(left: number[], right: number[]): number {
  // Native non-ASCII comparison orders supplementary scalars after BMP scalars,
  // unlike JavaScript's UTF-16 string relational comparison.
  for (let index = 0; index < Math.min(left.length, right.length); index++) {
    if (left[index] !== right[index]) return left[index] - right[index];
  }
  return left.length - right.length;
}
