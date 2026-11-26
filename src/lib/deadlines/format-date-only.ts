import type { DateOnly, DateOnlyParts } from "./types";

export function formatDateOnly(parts: DateOnlyParts): DateOnly {
  return String(parts.year).padStart(4, "0") + "-" + String(parts.month).padStart(2, "0") + "-" + String(parts.day).padStart(2, "0");
}
