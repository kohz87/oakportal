// "YYYY-MM-DD" for a stored date-only value.
export function storedDayKey(stored: Date): string {
  return stored.toISOString().slice(0, 10);
}
