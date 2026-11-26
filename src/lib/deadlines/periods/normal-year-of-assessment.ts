import type { DateOnly } from "@/lib/deadlines/types";

// Normal Singapore mapping: the year of assessment is the year after the financial period ends.
export function normalYearOfAssessment(periodEnd: DateOnly): number {
  return Number(periodEnd.slice(0, 4)) + 1;
}
