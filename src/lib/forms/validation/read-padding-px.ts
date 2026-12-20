// A padding in pixels from a stored value, as Oakcloud's parseInfoPaddingValue reads it: a number is rounded to a whole
// number, a string is parsed as an integer. Anything outside 0 to 80, or not a number, reads as null.
export function readPaddingPx(raw: unknown): number | null {
  const parsed = typeof raw === "number" ? raw : typeof raw === "string" ? Number.parseInt(raw, 10) : Number.NaN;
  if (!Number.isFinite(parsed)) return null;
  // Adding 0 turns a negative zero (from rounding -0.4) into 0.
  const whole = Math.round(parsed) + 0;
  return whole < 0 || whole > 80 ? null : whole;
}
