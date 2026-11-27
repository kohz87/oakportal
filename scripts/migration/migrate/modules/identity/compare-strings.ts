// Ascending order for plain strings (the order the source's ORDER BY gave for these ids and names).
export function compareStrings(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
