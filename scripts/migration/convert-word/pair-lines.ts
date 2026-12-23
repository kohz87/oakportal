// Pairs the lines with the same words in two prints, in order, as many as can be. A line without its like stands alone, with null for the other.
export function pairLines(before: readonly string[], after: readonly string[]): [number | null, number | null][] {
  // same[i][j]: how many lines can be paired from line i of the one and line j of the other on.
  const same = Array.from({ length: before.length + 1 }, () => new Uint32Array(after.length + 1));
  for (let i = before.length - 1; i >= 0; i--) for (let j = after.length - 1; j >= 0; j--) same[i]![j] = before[i] === after[j] ? same[i + 1]![j + 1]! + 1 : Math.max(same[i + 1]![j]!, same[i]![j + 1]!);
  const pairs: [number | null, number | null][] = [];
  let [i, j] = [0, 0];
  while (i < before.length || j < after.length) {
    if (i < before.length && j < after.length && before[i] === after[j]) pairs.push([i++, j++]);
    else if (j >= after.length || (i < before.length && same[i + 1]![j]! >= same[i]![j + 1]!)) pairs.push([i++, null]);
    else pairs.push([null, j++]);
  }
  return pairs;
}
