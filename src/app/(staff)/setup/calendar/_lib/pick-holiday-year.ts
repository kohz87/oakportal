// The year to show. The requested year when the calendar has holidays in it; otherwise the first year from the current one on, or the latest year when all are earlier. undefined when there are no holidays.
export function pickHolidayYear(years: readonly number[], requested: string | undefined, currentYear: number): number | undefined {
  if (years.length === 0) return undefined;
  const wanted = Number(requested);
  if (requested !== undefined && years.includes(wanted)) return wanted;
  const sorted = [...years].sort((a, b) => a - b);
  return sorted.find((year) => year >= currentYear) ?? sorted[sorted.length - 1];
}
