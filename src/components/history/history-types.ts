// The shared history screen (templates, standard clauses, generated documents). Each page turns its own version rows into these.

export interface HistoryVersion {
  number: number;
  /** What made it, in words: "Saved", "Restored version 3". */
  what: string;
  /** Who made it, or null when nobody is named (a version from before history began). */
  who: string | null;
  at: Date;
}

export interface HistoryView {
  /** The version picked in the list: the one a restore puts back. */
  selected: number;
  /** The version it is compared with. */
  compared: number;
  /** The page of the list, from 1. */
  page: number;
  /** On a phone: which of the two halves is on screen. */
  show: "list" | "compare";
}

/** What a restore action returns when it did not work; on success it sends the person on. */
export type RestoreState = { error?: string };
