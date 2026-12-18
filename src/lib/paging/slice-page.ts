export interface Paged<T> {
  rows: T[];
  total: number;
  page: number;
  pageSize: number;
}

// One page of a list already in memory. The page is clamped to the last page that exists (and to page 1 for an empty list), so a page that has
// gone stale after a delete still shows rows.
export function slicePage<T>(items: readonly T[], page: number, pageSize: number): Paged<T> {
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const current = Math.min(Math.max(1, Math.floor(page) || 1), pageCount);
  const start = (current - 1) * pageSize;
  return { rows: items.slice(start, start + pageSize), total: items.length, page: current, pageSize };
}
