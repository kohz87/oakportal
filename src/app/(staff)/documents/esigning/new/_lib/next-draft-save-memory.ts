import type { DraftSaveInput, DraftSaveMemory } from "./draft-save-status";

// What to remember after this look at the wizard. A save that has just finished (busy, then idle, with no error) fixes the
// content it held. Returns the same object when nothing changed, so it can be compared to skip an update.
export function nextDraftSaveMemory(memory: DraftSaveMemory, input: DraftSaveInput): DraftSaveMemory {
  if (input.busy !== null) return memory.wasBusy ? memory : { ...memory, wasBusy: true };
  if (!memory.wasBusy) return memory;
  return { wasBusy: false, saved: input.envelopeId && !input.error && !input.titleUnsaved ? input.snapshot : memory.saved };
}
