import { formatDateTime } from "@/lib/time/format";
import { FORBIDDEN_TEXT } from "@/server/mailbox-sync/mailbox-sync-constants";
import type { MailboxStatus } from "@/server/mailbox-sync/mailbox-status";

// The line under "Matched emails": when the mailbox was last read and how it went. Null when the mailbox sync is not set up.
export function mailboxStatusText(status: MailboxStatus): string | null {
  if (!status.configured) return null;
  if (!status.syncedAt) return "Not synced yet. It runs every 15 minutes, or press Sync now.";
  const when = "Last sync " + formatDateTime(status.syncedAt);
  if (!status.ok) {
    const error = status.error ?? "The sync could not finish.";
    // A refused mailbox does not fix itself, so only the other failures say the next run tries again.
    return when + ": " + error + (error === FORBIDDEN_TEXT ? "" : " It will try again.");
  }
  // A finished sync can still carry a note (emails it left out).
  return when + ": " + status.linked + (status.linked === 1 ? " email added." : " emails added.") + (status.error ? " " + status.error : "");
}
