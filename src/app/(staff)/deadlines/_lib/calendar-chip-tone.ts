import { deadlineTiming } from "@/server/deadlines/deadline-timing";
import type { CalendarItem } from "@/server/deadlines/group-deadline-calendar";
import { deadlineStatusView } from "./deadline-status-view";

export type CalendarChipTone = "filed" | "overdue" | "pending" | "tbc";

// The tone of a calendar chip, taken from the one deadline status (deadlineStatusView) so the chip never disagrees with the
// table row: filed, overdue, to be confirmed, or pending filing (which also covers due today, waived and cancelled).
export function calendarChipTone(item: CalendarItem, day: string, todayKey: string): CalendarChipTone {
  const kind = deadlineStatusView(item.status, deadlineTiming(item.status, day, todayKey), item.unconfirmed).kind;
  if (kind === "filed" || kind === "overdue") return kind;
  return kind === "to_confirm" ? "tbc" : "pending";
}
