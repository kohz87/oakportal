// The events of one calendar in the shared mailbox. Ids are encoded because Graph ids can hold "=" and "/" style characters.
// https://learn.microsoft.com/en-us/graph/api/user-post-events
export function calendarEventsPath(mailbox: string, calendarId: string): string {
  return "/users/" + encodeURIComponent(mailbox) + "/calendars/" + encodeURIComponent(calendarId) + "/events";
}
