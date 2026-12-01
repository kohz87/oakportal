// A percentage as whole hundredths of a percent (25.5 becomes 2550), so totals add up without rounding drift.
// Blank, missing or unreadable values count as zero.
export function percentToHundredths(value: string | number | { toString(): string } | null | undefined): number {
  if (value === null || value === undefined) return 0;
  const parsed = Number(value.toString().trim());
  return Number.isFinite(parsed) ? Math.round(parsed * 100) : 0;
}
