import { normalizeIdNumber } from "./normalize-id-number";

// The last four characters of the normalized ID number, stored in clear for the masked display.
// Values of 8 characters or fewer return null: a short number is never stored or shown in part.
export function idNumberLast4(value: string): string | null {
  const normalized = normalizeIdNumber(value);
  return normalized.length >= 9 ? normalized.slice(-4) : null;
}
