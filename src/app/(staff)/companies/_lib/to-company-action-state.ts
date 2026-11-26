import { AppError, ValidationError } from "@/lib/errors";
import type { CompanyActionState } from "./company-action-state";

const GENERIC_MESSAGE = "Could not save the company. Try again.";

// Maps a thrown error to a form state. Known errors show their message; anything else gets a generic line.
export function toCompanyActionState(err: unknown): CompanyActionState {
  if (err instanceof ValidationError) {
    return { ok: false, error: err.message, fieldErrors: err.fieldErrors };
  }
  if (err instanceof AppError) {
    return { ok: false, error: err.message };
  }
  return { ok: false, error: GENERIC_MESSAGE };
}
