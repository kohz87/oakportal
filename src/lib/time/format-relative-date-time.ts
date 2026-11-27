import { formatDateTime } from "./format-date-time";
import { pad2 } from "./pad-2";
import { relativeDayLabel } from "./relative-day-label";
import { singaporeParts } from "./singapore-parts";

// "Today 09:30", "Yesterday 15:10", "Thu 26 Nov 09:30"; the absolute "25 Nov 2026, 11:24" beyond a week.
export function formatRelativeDateTime(d: Date, now: Date = new Date()): string {
  const day = relativeDayLabel(d, now);
  if (!day) return formatDateTime(d);
  const p = singaporeParts(d);
  return `${day} ${pad2(p.hour)}:${pad2(p.minute)}`;
}
