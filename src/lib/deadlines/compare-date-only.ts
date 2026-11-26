import { parseDateOnly } from "./parse-date-only";
import type { DateOnly } from "./types";

// Returns a negative number, zero or a positive number. Validates both inputs.
export function compareDateOnly(left: DateOnly, right: DateOnly): number {
  parseDateOnly(left);
  parseDateOnly(right);
  return left < right ? -1 : left > right ? 1 : 0;
}
