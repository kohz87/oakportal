import { AppError, ValidationError } from "@/lib/errors";
import type { ActionFailure } from "./action-result";

// Maps any thrown value to a form result. App errors show their own message; anything else gets a generic line.
export function mapActionError(err: unknown): ActionFailure {
  if (err instanceof ValidationError) return { ok: false, error: err.message, fieldErrors: err.fieldErrors };
  if (err instanceof AppError) return { ok: false, error: err.message, fieldErrors: {} };
  console.error("Client page action failed", err);
  return { ok: false, error: "Something went wrong. Try again.", fieldErrors: {} };
}
