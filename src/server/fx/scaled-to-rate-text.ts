// Integer with `scale` implied decimal places back to text, e.g. BigInt(127000000) gives "1.27000000".
export function scaledToRateText(scaled: bigint, scale = 8): string {
  if (scaled < BigInt(0)) throw new RangeError("A rate cannot be negative.");
  const digits = scaled.toString().padStart(scale + 1, "0");
  return digits.slice(0, digits.length - scale) + "." + digits.slice(digits.length - scale);
}
