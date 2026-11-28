import { errorToForm } from "@/lib/error-to-form";
import type { BackupActionState } from "./backup-action-state";

// Maps a thrown error to the state a form shows. Typed errors show their message; anything else is logged and
// shown as a plain sentence, never as a stack.
export function backupActionError(err: unknown): BackupActionState {
  const mapped = errorToForm(err, "Backup action failed");
  if (mapped.isValidation) return { ok: false, error: mapped.error, fieldErrors: mapped.fieldErrors };
  return { ok: false, error: mapped.error };
}
