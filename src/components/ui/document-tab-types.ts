/** todo: something is still to do on it (orange). done: nothing is left (green, with a check mark). none: not known yet, or nothing to do. */
export type DocumentTabState = "todo" | "done" | "none";

export interface DocumentTab {
  id: string;
  name: string;
  state: DocumentTabState;
  /** The line under the name, also read out: "2 to fill in", "Complete". */
  note?: string;
  /** A low tab has room for a number only, before the name: "2", or "1/3". Without it a tab with something to do has a warning sign. */
  count?: number | string;
}
