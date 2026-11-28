import { errorToForm } from "@/lib/error-to-form";
import type { ScoreActionState } from "./score-action-state";

// Maps a thrown error to what a Score form shows. Typed errors show their message; anything else is logged and
// shown as a plain sentence.
export function scoreActionError(err: unknown): ScoreActionState {
  const mapped = errorToForm(err, "Score action failed");
  if (mapped.isValidation) return { ok: false, error: mapped.error, fieldErrors: mapped.fieldErrors };
  return { ok: false, error: mapped.error };
}
