// A colspan or rowspan attribute as a whole number of at least 1 (capped at 20).
export function spanOf(value: string | undefined): number {
  const n = Number(value);
  return Number.isInteger(n) && n > 1 ? Math.min(n, 20) : 1;
}
