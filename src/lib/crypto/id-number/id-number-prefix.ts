import { normalizeIdNumber } from "./normalize-id-number";

// The first character of the normalized ID number, stored in clear so lists can build a mask without decrypting.
// Values shorter than 9 characters return null: their mask never shows the first character.
export function idNumberPrefix(value: string): string | null {
  const normalized = normalizeIdNumber(value);
  return normalized.length >= 9 ? normalized.charAt(0) : null;
}
