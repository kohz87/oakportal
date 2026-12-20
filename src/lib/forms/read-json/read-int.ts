// A whole number from a stored value. A number is truncated toward zero. With strings allowed, a numeric string (after
// trimming, an optional sign and digits, with an optional decimal part that is truncated) is parsed; "1e3" is not. The
// result is then clamped into the range, or dropped (null) when it is outside it. Anything else reads as null.
export interface IntRange {
  min: number;
  max: number;
  over: "clamp" | "drop";
  strings?: boolean;
}

const NUMERIC_TEXT = /^[+-]?\d+(\.\d+)?$/;

export function readInt(raw: unknown, range: IntRange): number | null {
  let number: number;
  if (typeof raw === "number") {
    number = raw;
  } else if (range.strings && typeof raw === "string" && NUMERIC_TEXT.test(raw.trim())) {
    number = parseInt(raw.trim(), 10);
  } else {
    return null;
  }
  if (!Number.isFinite(number)) return null;
  // Adding 0 turns a negative zero (from Math.trunc(-0.9)) into 0.
  const whole = Math.trunc(number) + 0;
  if (whole < range.min) return range.over === "drop" ? null : range.min;
  if (whole > range.max) return range.over === "drop" ? null : range.max;
  return whole;
}
