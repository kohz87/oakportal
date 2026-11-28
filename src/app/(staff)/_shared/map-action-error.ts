import { errorToForm } from "@/lib/error-to-form";
import type { ActionFailure } from "./action-result";

// Maps any thrown value to a form result. App errors show their own message; anything else is logged and gets a generic line.
export function mapActionError(err: unknown): ActionFailure {
  const mapped = errorToForm(err, "Action failed");
  return { ok: false, error: mapped.error, fieldErrors: mapped.fieldErrors };
}
