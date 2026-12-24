// The day written as 2026-12-31 as a date (UTC midnight), or null when the calendar has no such day: JavaScript would turn 2026-02-31 into 3 March.
export function realDay(day: string): Date | null {
  const date = new Date(day + "T00:00:00Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === day ? date : null;
}
