const MS_PER_DAY = 86_400_000;

// Moves a "YYYY-MM-DD" day by whole calendar days. Pure calendar arithmetic, so no time zone is involved.
export function shiftDayKey(dayKey: string, days: number): string {
  const start = Date.UTC(Number(dayKey.slice(0, 4)), Number(dayKey.slice(5, 7)) - 1, Number(dayKey.slice(8, 10)));
  return new Date(start + days * MS_PER_DAY).toISOString().slice(0, 10);
}
