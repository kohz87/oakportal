import type { Ctx } from "@/lib/ctx/types";
import { addStoredDays } from "@/lib/deadlines/add-stored-days";
import { sgToday } from "@/lib/deadlines/sg-today";
import { appLink } from "@/server/score/app-link";
import { CALENDAR_WINDOW_DAYS } from "./calendar-constants";
import type { CalendarEntry } from "./calendar-types";
import { loadDeadlineEntries } from "./load-deadline-entries";
import { loadTaskEntries } from "./load-task-entries";

// What should be on the firm calendar now: open deadlines and open tasks due from today (Singapore) to 180 days ahead, both days included.
// The link is the path in Oakportal, with the host in front only when APP_URL is set.
export async function loadCalendarEntries(ctx: Ctx, now: Date = new Date()): Promise<CalendarEntry[]> {
  const from = sgToday(now);
  const to = addStoredDays(from, CALENDAR_WINDOW_DAYS);
  const [deadlines, tasks] = await Promise.all([loadDeadlineEntries(ctx, from, to), loadTaskEntries(ctx, from, to)]);
  return [...deadlines, ...tasks].map((entry) => ({ ...entry, link: appLink(entry.link) ?? entry.link }));
}
