import { errorToForm } from "@/lib/error-to-form";

export type IntakeActionResult = { ok: true; message?: string; companyId?: string } | { ok: false; error: string };

// What a person reads when an intake action fails. Only app errors carry text written for people.
export function toIntakeActionResult(err: unknown): IntakeActionResult {
  return { ok: false, error: errorToForm(err, "Intake action failed").error };
}
