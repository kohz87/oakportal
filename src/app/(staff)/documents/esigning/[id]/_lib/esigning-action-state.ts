import { errorToForm } from "@/lib/error-to-form";

// What an e-signing form or button gets back from its server action. Short sentences only, never a stack.
export type EsigningActionState =
  | { ok: true; message?: string }
  | { ok: false; error: string; fieldErrors: Record<string, string[]> };

export type RecipientLinkState = { ok: true; url: string } | { ok: false; error: string };

export function toEsigningActionState(err: unknown): { ok: false; error: string; fieldErrors: Record<string, string[]> } {
  const mapped = errorToForm(err, "E-signing action failed");
  return { ok: false, error: mapped.error, fieldErrors: mapped.fieldErrors };
}
