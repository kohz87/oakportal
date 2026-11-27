import type { CalendarItem } from "@/server/deadlines/group-deadline-calendar";

export type CalendarChipTone = "filed" | "overdue" | "pending" | "tbc";

// The tone of a calendar chip, as the mockup toned them: filed, overdue, pending filing, to be confirmed.
export function calendarChipTone(item: CalendarItem, day: string, todayKey: string): CalendarChipTone {
  if (item.status === "COMPLETED") return "filed";
  if (item.status === "OPEN" && item.unconfirmed) return "tbc";
  if (item.status === "OPEN" && day < todayKey) return "overdue";
  return "pending";
}
