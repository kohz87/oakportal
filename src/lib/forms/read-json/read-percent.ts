// A percentage from a stored number: rounded to a whole number and kept between 0 and 100. Anything that is not a finite
// number gives the fallback. Numeric strings are not parsed here.
export function readPercent(raw: unknown, fallback: number): number {
  if (typeof raw !== "number" || !Number.isFinite(raw)) return fallback;
  return Math.min(100, Math.max(0, Math.round(raw)));
}
