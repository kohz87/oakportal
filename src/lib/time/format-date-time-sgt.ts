import { formatDateTime } from "./format-date-time";

// A moment in Singapore time with the zone named, e.g. "15 Dec 2026, 14:00 SGT". Client-safe.
export function formatDateTimeSgt(d: Date): string {
  return formatDateTime(d) + " SGT";
}
