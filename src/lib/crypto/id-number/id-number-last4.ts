import { normalizeIdNumber } from "./normalize-id-number";

// The last four characters of the normalized ID number. Stored in clear for display and search.
export function idNumberLast4(value: string): string {
  return normalizeIdNumber(value).slice(-4);
}
