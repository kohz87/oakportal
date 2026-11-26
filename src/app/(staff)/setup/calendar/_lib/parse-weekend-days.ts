// Chip values back to weekday numbers: whole numbers 0 to 6, unique and sorted.
export function parseWeekendDays(values: readonly string[]): number[] {
  const days = values.map((value) => (value.trim() === "" ? Number.NaN : Number(value))).filter((day) => Number.isInteger(day) && day >= 0 && day <= 6);
  return [...new Set(days)].sort((a, b) => a - b);
}
