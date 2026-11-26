// Warns for each year that has due dates but no public holidays in the calendar (when the calendar has some):
// business-day rules for that year are calculated as if there were no holidays.
export function holidayCoverageWarnings(holidays: Date[], occurrences: { dueDate: Date }[]): string[] {
  if (holidays.length === 0) return [];
  const holidayYears = new Set(holidays.map((holiday) => new Date(holiday.getTime() + 8 * 3600 * 1000).getUTCFullYear()));
  const dueYears = [...new Set(occurrences.map((o) => o.dueDate.getUTCFullYear()))].sort();
  return dueYears
    .filter((year) => !holidayYears.has(year))
    .map((year) => "The business calendar has no public holidays for " + year + "; deadlines in that year ignore holidays.");
}
