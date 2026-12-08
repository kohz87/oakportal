// How the mailbox sync stands, for the Communication page. configured is false when the connector is off, Read email is off or no mailbox is set.
export interface MailboxStatus {
  configured: boolean;
  /** The latest folder sync, or null when it has never run. */
  syncedAt: Date | null;
  ok: boolean;
  /** A short fixed text about the last failure, or null. */
  error: string | null;
  /** Emails added by the last run (both folders). */
  linked: number;
}
