// Most clients first, then alphabetical by the given text.
export function sortByClientCount<T>(items: readonly T[], count: (item: T) => number, text: (item: T) => string): T[] {
  return [...items].sort((a, b) => count(b) - count(a) || text(a).localeCompare(text(b)));
}
