// "YYYY-MM-DD" for a stored date-only value (UTC midnight, the @db.Date convention).
export function storedDayKey(stored: Date): string {
  return stored.toISOString().slice(0, 10);
}
