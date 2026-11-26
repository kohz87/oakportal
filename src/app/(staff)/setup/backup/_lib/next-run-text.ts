import { formatDateTime } from "@/lib/time/format";

// The line under the schedule heading: when the next run is, or that the schedule is off.
export function nextRunText(enabled: boolean, nextRunAt: Date | null): string {
  if (!enabled || !nextRunAt) return "Off. Turn it on to back up on a schedule.";
  return "Next run " + formatDateTime(nextRunAt) + " (Singapore time)";
}
