// One page (from 1) of an array that is already in order, for lists that are loaded whole and cut into pages for display.
export function paginateRows<T>(rows: readonly T[], page: number, pageSize: number): T[] {
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(Math.max(1, page), pageCount);
  return rows.slice((current - 1) * pageSize, current * pageSize);
}
