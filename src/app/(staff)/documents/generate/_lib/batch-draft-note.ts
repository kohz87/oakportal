import { formatClockSgt } from "@/lib/time/format-clock-sgt";

export interface BatchDraftNoteInput {
  /** The saved draft's id, or null while the batch has never been saved. */
  draftId: string | null;
  /** The key of the state last saved, or null when nothing has been saved in this mount. */
  savedKey: string | null;
  /** The key of the state on screen now. */
  key: string;
  saving: boolean;
  failed: boolean;
  /** It is tried again by itself. */
  retrying?: boolean;
  savedAt: Date | null;
}

// The quiet status beside the buttons: what the last save did, in plain words. Null when there is nothing to say yet.
export function batchDraftNote({ draftId, savedKey, key, saving, failed, retrying = false, savedAt }: BatchDraftNoteInput): string | null {
  if (saving) return "Saving...";
  if (failed) return retrying ? "Not saved. Trying again by itself." : "Not saved";
  if (!draftId) return null;
  if (savedKey !== key) return "Changes not saved yet";
  return "Draft saved" + (savedAt ? " " + formatClockSgt(savedAt) : "");
}
