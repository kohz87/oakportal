// Link to the calendar screen for one calendar, optionally on one holiday year.
export function calendarHref(calendarId: string, year?: number): string {
  const params = new URLSearchParams({ calendar: calendarId });
  if (year !== undefined) params.set("year", String(year));
  return "/setup/calendar?" + params.toString();
}
