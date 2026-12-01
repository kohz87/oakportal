"use client";

import { useState } from "react";
import { draftSaveStatus, type DraftSaveInput } from "../_lib/draft-save-status";
import { nextDraftSaveMemory } from "../_lib/next-draft-save-memory";

const WORDS = { saving: "Saving...", saved: "Draft saved", unsaved: "Changes not saved yet" } as const;

// A quiet line next to the title: "Saving..." while the wizard saves, "Draft saved" when what is on screen is what was saved,
// and "Changes not saved yet" after an edit (or a failed save). The wizard saves each step as it goes, so a refresh resumes it.
export function DraftSavedNote(input: DraftSaveInput) {
  const [memory, setMemory] = useState({ wasBusy: false, saved: input.envelopeId ? input.snapshot : (null as string | null) });
  const next = nextDraftSaveMemory(memory, input);
  if (next !== memory) setMemory(next);
  const status = draftSaveStatus(next, input);
  if (status === "none") return null;
  return (
    <span className="foot-note" role="status">
      {WORDS[status]}
    </span>
  );
}
