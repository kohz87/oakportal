import { normalizeValue } from "./normalize-value";

// True when the expected value and the stored value are the same after normalising.
export function valuesMatch(expected: unknown, actual: unknown): boolean {
  return normalizeValue(expected) === normalizeValue(actual);
}
