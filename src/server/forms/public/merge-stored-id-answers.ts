import { decryptIdNumber } from "@/lib/crypto/id-number/decrypt-id-number";
import { readRepeatSections } from "@/server/forms/repeat/read-repeat-sections";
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
  // The ID numbers inside a repeating section are kept slot by slot (mergeStoredEntryIds), never as one flat value.
  const inSection = new Set(readRepeatSections(fields).flatMap((section) => section.fields.map((member) => member.key)));
  for (const field of fields) {
    if (!field.isIdNumber || inSection.has(field.key)) continue;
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
