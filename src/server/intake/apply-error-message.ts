import { AppError } from "@/lib/errors";

const GENERIC = "This change could not be saved. Try again, or reject it.";

// The message a person sees for one failed change. Only app errors carry text written for people.
export function applyErrorMessage(err: unknown): string {
  return err instanceof AppError ? err.message : GENERIC;
}
