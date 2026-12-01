import { formatDateTime } from "@/lib/time/format-date-time";

// The When cell of the audit history tables: "25 Nov 2026, 11:24", the same as every other date and time.
export function formatAuditWhen(at: Date): string {
  return formatDateTime(at);
}
