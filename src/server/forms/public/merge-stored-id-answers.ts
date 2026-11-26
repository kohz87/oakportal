import { decryptIdNumber } from "@/lib/crypto/id-number/decrypt-id-number";
import type { PublicFormField } from "./public-form-view";

// A blank ID-number input keeps the value stored in the draft ({ masked, encrypted }). The encrypted value is decrypted
// here only, so the submission can encrypt it again through the one submit path.
export function mergeStoredIdAnswers(
  fields: readonly PublicFormField[],
  submitted: Record<string, unknown>,
  stored: Record<string, unknown> | null,
): Record<string, unknown> {
  const merged: Record<string, unknown> = { ...submitted };
  if (stored === null) return merged;
  for (const field of fields) {
    if (!field.isIdNumber) continue;
    const typed = merged[field.key];
    if (typeof typed === "string" && typed.trim() !== "") continue;
    const kept = stored[field.key];
    const encrypted = kept !== null && typeof kept === "object" ? (kept as { encrypted?: unknown }).encrypted : undefined;
    if (typeof encrypted !== "string") continue;
    try {
      merged[field.key] = decryptIdNumber(encrypted);
    } catch {
      delete merged[field.key];
    }
  }
  return merged;
}
