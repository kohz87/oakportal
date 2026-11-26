import { AppError, ValidationError } from "@/lib/errors";

export type IntakeActionResult = { ok: true; message?: string } | { ok: false; error: string };

// What a person reads when an intake action fails. Only app errors carry text written for people.
export function toIntakeActionResult(err: unknown): IntakeActionResult {
  if (err instanceof ValidationError || err instanceof AppError) return { ok: false, error: err.message };
  return { ok: false, error: "Something went wrong. Try again." };
}
