// One page (from 1) of an array that is already in order, for lists that are loaded whole and cut into pages for display.
// A page size below 1 reads as 1 and a page that is not a number reads as page 1, so no input can silently return an empty list.
export function paginateRows<T>(rows: readonly T[], page: number, pageSize: number): T[] {
  const size = Math.max(1, Math.floor(pageSize) || 1);
  const pageCount = Math.max(1, Math.ceil(rows.length / size));
  const current = Math.min(Math.max(1, Number.isNaN(page) ? 1 : page), pageCount);
  return rows.slice((current - 1) * size, current * size);
}
