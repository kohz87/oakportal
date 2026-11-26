import { AppError, ValidationError } from "@/lib/errors";
import type { TemplateActionState } from "./template-action-state";

// Maps a service error to the form state. Anything that is not an AppError is rethrown.
export function actionErrorState(err: unknown, values?: Record<string, string>): TemplateActionState {
  if (err instanceof ValidationError) return { ok: false, error: err.message, fieldErrors: err.fieldErrors, values };
  if (err instanceof AppError) return { ok: false, error: err.message, values };
  throw err;
}
