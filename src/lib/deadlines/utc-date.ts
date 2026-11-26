// Builds a UTC Date from calendar parts. Date.UTC maps years 0-99 to 1900-1999, so those are fixed up.
export function utcDate(year: number, monthIndex: number, day: number): Date {
  const result = new Date(Date.UTC(year, monthIndex, day));
  if (year >= 0 && year <= 99) result.setUTCFullYear(year, monthIndex, day);
  return result;
}
