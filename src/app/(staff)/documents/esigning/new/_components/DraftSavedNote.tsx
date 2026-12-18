import { formatClockSgt } from "@/lib/time/format-clock-sgt";
import type { DraftSaveStatus } from "../_lib/draft-save-status";

const WORDS = { saving: "Saving...", saved: "Draft saved", unsaved: "Changes not saved yet", failed: "Not saved" } as const;

// The quiet line on the floating bar: saving, "Draft saved" with the Singapore time of the last save, changed since, or not saved.
export function DraftSavedNote({ status, savedAt }: { status: DraftSaveStatus; savedAt: Date | null }) {
  if (status === "none") return null;
  const time = status === "saved" && savedAt ? " " + formatClockSgt(savedAt) : "";
  return (
    <span className={status === "failed" ? "form-error" : "foot-note"} role="status">
      {WORDS[status] + time}
    </span>
  );
}
