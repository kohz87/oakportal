const MS_PER_DAY = 86_400_000;

// Adds whole days to a stored date-only value (UTC midnight).
export function addStoredDays(day: Date, days: number): Date {
  return new Date(day.getTime() + days * MS_PER_DAY);
}
