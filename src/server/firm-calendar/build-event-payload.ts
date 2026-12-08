import { CALENDAR_TIME_ZONE } from "./calendar-constants";
import type { CalendarEntry, EventPayload } from "./calendar-types";
import { nextDayKey } from "./next-day-key";

// The all-day event of one entry. Both ends are midnight in the same zone, which is what Graph requires of an all-day event; the end is the
// next midnight, the way Outlook keeps it. No reminder, and free, so it does not block anyone's time.
// https://learn.microsoft.com/en-us/graph/api/resources/event (isAllDay)  https://learn.microsoft.com/en-us/graph/api/resources/itembody (text)
export function buildEventPayload(entry: CalendarEntry): EventPayload {
  const lines = ["Responsible: " + (entry.responsible ?? "Unassigned"), "Status: " + entry.statusText, "Open in Oakportal: " + entry.link];
  return {
    subject: entry.companyName ? entry.title + " · " + entry.companyName : entry.title,
    body: { contentType: "text", content: lines.join("\n") },
    isAllDay: true,
    start: { dateTime: entry.dayKey + "T00:00:00", timeZone: CALENDAR_TIME_ZONE },
    end: { dateTime: nextDayKey(entry.dayKey) + "T00:00:00", timeZone: CALENDAR_TIME_ZONE },
    showAs: "free",
    isReminderOn: false,
  };
}
