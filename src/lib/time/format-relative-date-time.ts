import { formatDateTime } from "./format-date-time";

// Lists, activity and audit show "25 Nov 2026, 11:24" (Singapore time, 24-hour clock), the same as everywhere else.
export function formatRelativeDateTime(d: Date): string {
  return formatDateTime(d);
}
