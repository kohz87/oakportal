import { formatDateTime } from "@/lib/time/format-date-time";

// The When cell of the audit history tables (mockup): "25 Nov 2026 11:24", with no comma, so it stays on one line.
export function formatAuditWhen(at: Date): string {
  return formatDateTime(at).replace(", ", " ");
}
