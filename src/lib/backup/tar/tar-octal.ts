// Octal text for a tar numeric field: zero-padded digits and a trailing NUL, exactly `width` bytes long.
export function tarOctal(value: number, width: number): string {
  if (!Number.isInteger(value) || value < 0) throw new RangeError("Tar numeric fields hold whole non-negative numbers.");
  const digits = value.toString(8);
  if (digits.length > width - 1) throw new RangeError("Value is too large for a tar header field.");
  return digits.padStart(width - 1, "0") + "\0";
}
