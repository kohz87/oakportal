// The day after "YYYY-MM-DD". An all-day event ends at the midnight that follows its last day.
export function nextDayKey(dayKey: string): string {
  const [year, month, day] = dayKey.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(year, month - 1, day + 1)).toISOString().slice(0, 10);
}
