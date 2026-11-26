// The last day of a month (month index 0 to 11, may overflow into the next year) as "YYYY-MM-DD".
export function lastDayKey(year: number, monthIndex: number): string {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).toISOString().slice(0, 10);
}
