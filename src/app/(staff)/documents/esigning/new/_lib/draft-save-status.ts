export type DraftSaveStatus = "none" | "saving" | "saved" | "unsaved" | "failed";

// Where the draft stands: nothing yet, saving now, saved, or changed since the last save ("failed" when that save was refused).
// An error with nothing unsaved (such as "Not sent") leaves the draft saved.
export function draftSaveStatus(input: { envelopeId: string | null; saving: boolean; unsaved: boolean; failed: boolean }): DraftSaveStatus {
  if (!input.envelopeId) return "none";
  if (input.saving) return "saving";
  if (input.unsaved) return input.failed ? "failed" : "unsaved";
  return "saved";
}
