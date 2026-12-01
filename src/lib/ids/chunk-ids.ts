// The ids cut into groups of at most size (default 10,000), so a query's "in" list never grows past what the database accepts.
export function chunkIds<T>(ids: readonly T[], size = 10_000): T[][] {
  const groups: T[][] = [];
  for (let start = 0; start < ids.length; start += size) groups.push(ids.slice(start, start + size));
  return groups;
}
