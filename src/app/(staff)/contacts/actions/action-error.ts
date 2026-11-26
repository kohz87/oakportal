import { AppError, ValidationError } from "@/lib/errors";
import type { ActionFailure } from "./action-result";

// Maps any thrown value to a form-safe failure. Stacks and internal messages never reach the page.
export function actionErrorOf(err: unknown): ActionFailure {
  if (err instanceof ValidationError) return { ok: false, error: err.message, fieldErrors: err.fieldErrors };
  if (err instanceof AppError) return { ok: false, error: err.message, fieldErrors: {} };
  console.error(err);
  return { ok: false, error: "Something went wrong. Try again.", fieldErrors: {} };
}
