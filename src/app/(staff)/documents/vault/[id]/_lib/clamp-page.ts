// A page number inside 1..pageCount. Anything else (NaN, 0, past the end) goes to the nearest valid page.
export function clampPage(page: number, pageCount: number): number {
  if (pageCount < 1) return 1;
  const whole = Number.isFinite(page) ? Math.floor(page) : 1;
  return Math.min(pageCount, Math.max(1, whole));
}
