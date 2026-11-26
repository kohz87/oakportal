import { AppError, ValidationError } from "@/lib/errors";

// What an e-signing form or button gets back from its server action. Short sentences only, never a stack.
export type EsigningActionState =
  | { ok: true; message?: string }
  | { ok: false; error: string; fieldErrors: Record<string, string[]> };

export type RecipientLinkState = { ok: true; url: string } | { ok: false; error: string };

export const IDLE_ESIGNING_STATE: EsigningActionState = { ok: true };

export function toEsigningActionState(err: unknown): { ok: false; error: string; fieldErrors: Record<string, string[]> } {
  if (err instanceof ValidationError) return { ok: false, error: err.message, fieldErrors: err.fieldErrors };
  if (err instanceof AppError) return { ok: false, error: err.message, fieldErrors: {} };
  return { ok: false, error: "Something went wrong. Try again.", fieldErrors: {} };
}
