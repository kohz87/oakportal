import { AppError, ValidationError } from "@/lib/errors";
import { logger } from "@/lib/log/logger";
import type { BackupActionState } from "./backup-action-state";

// Maps a thrown error to the state a form shows. Typed errors show their message; anything else is logged and
// shown as a plain sentence, never as a stack.
export function backupActionError(err: unknown): BackupActionState {
  if (err instanceof ValidationError) return { ok: false, error: err.message, fieldErrors: err.fieldErrors };
  if (err instanceof AppError) return { ok: false, error: err.message };
  logger.error("Backup action failed", { reason: err instanceof Error ? err.message : "unknown" });
  return { ok: false, error: "Something went wrong. Try again." };
}
