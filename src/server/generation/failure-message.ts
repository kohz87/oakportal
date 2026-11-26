import { AppError } from "@/lib/errors";

// The text shown for a failed item: app errors say what went wrong; anything else gets a plain line.
export function failureMessage(err: unknown): string {
  if (err instanceof AppError) return err.message;
  return "This document could not be rendered. Try again.";
}

