// The page to show for a list. A page belongs to the key it was asked for (the source, company and search text), so when the key changes the
// list starts again at page 1.
export function pageForKey(held: { key: string; page: number }, key: string): number {
  return held.key === key ? held.page : 1;
}
