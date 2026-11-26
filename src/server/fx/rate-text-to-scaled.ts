// "1.2700" to an integer with `scale` decimal places, e.g. "1.27" gives BigInt(127000000) at scale 8.
// Plain unsigned decimals only; more decimals than `scale` throws a RangeError.
export function rateTextToScaled(text: string, scale = 8): bigint {
  const match = /^(\d{1,12})(?:\.(\d+))?$/.exec(text.trim());
  if (!match) throw new RangeError("Not a plain decimal number: " + text);
  const fraction = match[2] ?? "";
  if (fraction.length > scale) throw new RangeError("Too many decimal places (at most " + scale + "): " + text);
  return BigInt(match[1] + fraction.padEnd(scale, "0"));
}
