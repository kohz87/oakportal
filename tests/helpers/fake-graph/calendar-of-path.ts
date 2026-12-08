// "/users/<mailbox>/calendars/<calendar>/events/..." gives the calendar id (a recorded path is already decoded).
export function calendarOfPath(path: string): string {
  return path.split("/")[4] ?? "";
}
