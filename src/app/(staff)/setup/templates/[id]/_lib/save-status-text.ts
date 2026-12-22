export interface SaveStatus {
  pending: boolean;
  dirty: boolean;
  /** The version on screen; a save makes the next one. */
  version: number;
  savedAt?: string;
  note?: string;
}

// The line beside Save template: what is happening to the text, and which version saving makes.
export function saveStatusText({ pending, dirty, version, savedAt, note }: SaveStatus): string {
  if (pending) return "Saving…";
  if (dirty) return "Not saved yet. Saving makes version " + (version + 1) + ".";
  if (savedAt) return "Saved " + savedAt + (note ? ". " + note : "");
  return "All saved. Documents already made never change.";
}
