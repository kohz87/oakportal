// The list with one entry moved one place up (-1) or down (1). At either end it stays as it is.
export function swapPicks<T>(list: readonly T[], at: number, by: -1 | 1): T[] {
  const next = [...list];
  const other = at + by;
  if (at < 0 || at >= list.length || other < 0 || other >= list.length) return next;
  [next[at], next[other]] = [next[other]!, next[at]!];
  return next;
}
