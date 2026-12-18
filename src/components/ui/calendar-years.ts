import { CALENDAR_FIRST_YEAR, CALENDAR_LAST_YEAR } from "./calendar-constants";

// The years for the year list, newest first: from the max year (or 2100) down to the min year (or 1900). The shown year is
// always in the list, so a date typed far outside that range still shows.
export function calendarYears(shownYear: number, min?: string, max?: string): number[] {
  const newest = Math.max(max ? Number(max.slice(0, 4)) : CALENDAR_LAST_YEAR, shownYear);
  const oldest = Math.min(min ? Number(min.slice(0, 4)) : CALENDAR_FIRST_YEAR, shownYear);
  const years: number[] = [];
  for (let year = newest; year >= oldest; year--) years.push(year);
  return years;
}
