import { errorToForm } from "@/lib/error-to-form";
import type { TemplateActionState } from "./template-action-state";

// Maps a service error to the form state. Unexpected errors are logged and shown as a generic line with a reference.
export function actionErrorState(err: unknown, values?: Record<string, string>): TemplateActionState {
  const mapped = errorToForm(err, "Template action failed");
  if (mapped.isValidation) return { ok: false, error: mapped.error, fieldErrors: mapped.fieldErrors, values };
  return { ok: false, error: mapped.error, values };
}
