import { formatDateTime } from "@/lib/time/format";

// "Last good backup: 24 Dec 2026, 02:30.", from the backup list (newest first).
export function lastGoodText(rows: readonly { status: string; createdAt: Date }[]): string {
  const last = rows.find((row) => row.status === "COMPLETED");
  return "Last good backup: " + (last ? formatDateTime(last.createdAt) : "none yet") + ".";
}
