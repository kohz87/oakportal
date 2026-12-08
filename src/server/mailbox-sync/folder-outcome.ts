// How one folder's round went: this run's counts and a short plain text for the Communication page (never mail content or an address).
export interface FolderOutcome {
  folder: string;
  ok: boolean;
  /** Messages read this run (with an internet message id, not removed). */
  seen: number;
  /** Communication rows created this run. */
  linked: number;
  /** Messages whose own values could not be stored (too long, bad characters), so the round moved past them. */
  skipped: number;
  error: string | null;
  /** True when the round ended early because the mailbox settings changed (or the feature was switched off) while it ran. */
  stopped: boolean;
}
