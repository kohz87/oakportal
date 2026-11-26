// A stored day (UTC midnight) to Singapore midnight of the same calendar day, the form the date engine takes.
export function toSgMidnight(stored: Date): Date {
  return new Date(stored.toISOString().slice(0, 10) + "T00:00:00+08:00");
}
