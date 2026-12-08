import type { FolderOutcome } from "./folder-outcome";

// What a sync call did. "not-configured": the connector is off, Read email is off or no mailbox is set. "already-running": another run
// holds this workspace's lock.
export type MailboxSyncResult =
  | { status: "not-configured" }
  | { status: "already-running" }
  | { status: "done"; ok: boolean; seen: number; linked: number; folders: FolderOutcome[] };
