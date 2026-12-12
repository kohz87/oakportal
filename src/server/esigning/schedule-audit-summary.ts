import { formatDateTimeSgt } from "@/lib/time/format-date-time-sgt";

// The audit line for a schedule change, in plain words: "Changed the expiry of Lease to 15 Dec 2026, 23:59 SGT", "Removed the expiry
// of Lease", "Changed the reminder settings of Lease"; both changes are joined into one sentence.
export function scheduleAuditSummary(input: { title: string; expiryChanged: boolean; newExpiry: Date | null; remindersChanged: boolean }): string {
  if (input.expiryChanged && input.newExpiry === null) {
    return "Removed the expiry of " + input.title + (input.remindersChanged ? " and changed its reminder settings" : "");
  }
  if (input.expiryChanged && input.newExpiry) {
    const text = "Changed the expiry of " + input.title + " to " + formatDateTimeSgt(input.newExpiry);
    return text + (input.remindersChanged ? " and changed its reminder settings" : "");
  }
  return "Changed the reminder settings of " + input.title;
}
