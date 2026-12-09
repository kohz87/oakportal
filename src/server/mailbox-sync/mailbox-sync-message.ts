import type { MailboxSyncResult } from "./mailbox-sync-result";
import { skippedText } from "./skipped-text";

// The plain sentence that tells a person what Sync now did. Counts and fixed texts only.
export function mailboxSyncMessage(result: MailboxSyncResult): string {
  if (result.status === "not-configured") return "Mailbox sync is off. Turn on Read the mailbox into Communication and set the shared mailbox in Setup › Connectors.";
  if (result.status === "already-running") return "A sync is already running. Try again in a minute.";
  if (!result.ok) return result.folders.find((folder) => folder.error !== null)?.error ?? "The sync could not finish.";
  const skipped = result.folders.reduce((sum, folder) => sum + folder.skipped, 0);
  const added = result.linked === 1 ? "Sync finished: 1 email added." : "Sync finished: " + result.linked + " emails added.";
  return skipped > 0 ? added + " " + skippedText(skipped) : added;
}
