import { AppError, NotFoundError, PermissionError, ValidationError } from "@/lib/errors";

export interface StepErrorInfo {
  permanent: boolean;
  code: string;
  message: string;
}

// AI connector problems that waiting will not fix (not set up, no default, bad settings, provider not available).
const PERMANENT_AI_CODES: readonly string[] = ["AI_NOT_SET_UP", "AI_NEEDS_DEFAULT", "AI_INVALID", "AI_PROVIDER_UNAVAILABLE"];

// Permanent errors go to a person at once: a bad input, a missing permission, a missing record, or an AI connector that is not usable.
// Everything else is retried. A retryable error's text is generic, so nothing from a service error reaches the run history unchecked.
export function classifyStepError(err: unknown): StepErrorInfo {
  if (err instanceof ValidationError || err instanceof PermissionError || err instanceof NotFoundError) {
    return { permanent: true, code: err.code, message: err.message };
  }
  if (err instanceof AppError && PERMANENT_AI_CODES.includes(err.code)) {
    return { permanent: true, code: err.code, message: err.message };
  }
  return { permanent: false, code: err instanceof Error ? err.name.slice(0, 90) : "UnknownError", message: "Something went wrong. It will be tried again." };
}
