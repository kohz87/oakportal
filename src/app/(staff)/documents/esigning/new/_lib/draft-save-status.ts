export interface DraftSaveMemory {
  /** The wizard was busy saving at the last look, so the next idle moment is a finished save. */
  wasBusy: boolean;
  /** The wizard's content as it was when the last save finished; null before any save. */
  saved: string | null;
}

export interface DraftSaveInput {
  envelopeId: string | null;
  /** What the wizard is doing, null when idle. */
  busy: string | null;
  error: string | null;
  /** The content the saves cover (signers, CC, delivery and so on), as text, so two looks can be compared. */
  snapshot: string;
}

export type DraftSaveStatus = "none" | "saving" | "saved" | "unsaved";

// Where the draft stands: nothing yet, saving now, saved (the content is what the last finished save held), or changed since.
// A failed save counts as not saved.
export function draftSaveStatus(memory: DraftSaveMemory, input: DraftSaveInput): DraftSaveStatus {
  if (!input.envelopeId) return "none";
  if (input.busy !== null) return "saving";
  if (input.error) return "unsaved";
  if (memory.saved === null) return "none";
  return memory.saved === input.snapshot ? "saved" : "unsaved";
}
