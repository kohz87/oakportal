import { formatDate } from "./format-date";

// Lists, activity and audit show the same absolute date as everywhere else: "25 Nov 2026". Kept as a name so call sites read
// as "a list date"; there is deliberately no "Today" or weekday form, so one column never mixes formats.
export function formatRelativeDate(d: Date): string {
  return formatDate(d);
}
