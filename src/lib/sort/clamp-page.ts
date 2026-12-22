// The page to read for a list of `total` rows: the page asked for, kept between 1 and the last page, so a link past the end shows the last page, not an empty one.
export function clampPage(page: number, total: number, pageSize: number): number {
  const pageCount = Math.max(1, Math.ceil(total / Math.max(1, Math.floor(pageSize) || 1)));
  return Math.min(Math.max(1, Number.isNaN(page) ? 1 : Math.floor(page)), pageCount);
}
