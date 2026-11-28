import { errorToForm } from "@/lib/error-to-form";
import type { CompanyActionState } from "./company-action-state";

const GENERIC_MESSAGE = "Could not save the company. Try again.";

// Maps a thrown error to a form state. Known errors show their message; anything else is logged and gets a generic line.
export function toCompanyActionState(err: unknown): CompanyActionState {
  const mapped = errorToForm(err, "Company action failed", GENERIC_MESSAGE);
  if (mapped.isValidation) return { ok: false, error: mapped.error, fieldErrors: mapped.fieldErrors };
  return { ok: false, error: mapped.error };
}
