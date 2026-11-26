// The first instant of a calendar day (YYYY-MM-DD) in Asia/Singapore, which has no daylight saving time.
export function singaporeDayStart(day: string): Date {
  return new Date(day + "T00:00:00+08:00");
}
