// Calls visit once for every unordered pair of items.
export function forEachUnorderedPair<T>(items: readonly T[], visit: (first: T, second: T) => void): void {
  for (let i = 0; i < items.length; i += 1) {
    for (let j = i + 1; j < items.length; j += 1) visit(items[i], items[j]);
  }
}
