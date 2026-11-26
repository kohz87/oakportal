import { AppError, ValidationError } from "@/lib/errors";
import type { VaultActionState } from "./vault-action-state";

// Maps a thrown error to the form state. Only app errors (whose messages are written for people) are shown.
export function toVaultActionState(err: unknown): { ok: false; error: string; fieldErrors: Record<string, string[]> } {
  if (err instanceof ValidationError) return { ok: false, error: err.message, fieldErrors: err.fieldErrors };
  if (err instanceof AppError) return { ok: false, error: err.message, fieldErrors: {} };
  return { ok: false, error: "Something went wrong. Try again.", fieldErrors: {} };
}

export type { VaultActionState };
