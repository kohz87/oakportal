import type { SignField } from "./signing-model";

// Whether the signer must act on a field. Signatures and initials always count; the date is written by the server.
export function isFieldNeeded(field: Pick<SignField, "type" | "required">): boolean {
  if (field.type === "SIGNATURE" || field.type === "INITIALS") return true;
  if (field.type === "DATE_SIGNED") return false;
  return field.required;
}
