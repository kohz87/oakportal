import { compareDateOnly } from "@/lib/deadlines/compare-date-only";
import type { DateOnly } from "@/lib/deadlines/types";

export type Span = { start: DateOnly; end: DateOnly };

// True when two inclusive date spans share at least one day.
export function spansOverlap(left: Span, right: Span): boolean {
  return compareDateOnly(left.start, right.end) <= 0 && compareDateOnly(right.start, left.end) <= 0;
}
