import { AppError, ValidationError } from "@/lib/errors";
import { logger } from "@/lib/log/logger";
import type { ScoreActionState } from "./score-action-state";

// Maps a thrown error to what a Score form shows. Typed errors show their message; anything else is logged and
// shown as a plain sentence.
export function scoreActionError(err: unknown): ScoreActionState {
  if (err instanceof ValidationError) return { ok: false, error: err.message, fieldErrors: err.fieldErrors };
  if (err instanceof AppError) return { ok: false, error: err.message };
  logger.error("Score action failed", { reason: err instanceof Error ? err.message : "unknown" });
  return { ok: false, error: "Something went wrong. Try again." };
}
