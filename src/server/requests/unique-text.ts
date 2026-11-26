// Trims each value, drops empty ones and removes repeats, keeping the first order.
export function uniqueText(values: readonly string[]): string[] {
  return [...new Set(values.map((value) => value.trim()).filter((value) => value.length > 0))];
}
