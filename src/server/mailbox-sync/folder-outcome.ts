// How one folder's round went: this run's counts and a short plain text for the Communication page (never mail content or an address).
export interface FolderOutcome {
  folder: string;
  ok: boolean;
  /** Messages read this run (with an internet message id, not removed). */
  seen: number;
  /** Communication rows created this run. */
  linked: number;
  /** Messages that could not be stored even on a second try, so the round moved past them. */
  skipped: number;
  error: string | null;
}
