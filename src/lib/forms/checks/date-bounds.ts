// The allowed range of a date question: the later of its fixed or relative minimum, and the earlier of its fixed or relative
// maximum. Either end may be missing. Plain string comparison is right for "YYYY-MM-DD" days.
import type { FieldValidation } from "@/lib/forms/validation/field-validation";
import { relativeDayBound } from "./relative-day-bound";
import { resolveDayBound } from "./resolve-day-bound";

export function dateBounds(rules: FieldValidation, answers: Record<string, unknown>, today: string): { min?: string; max?: string } {
  const mins = [resolveDayBound(rules.minDate, today), relativeDayBound(rules, "min", answers)].filter(
    (value): value is string => value !== undefined,
  );
  const maxes = [resolveDayBound(rules.maxDate, today), relativeDayBound(rules, "max", answers)].filter(
    (value): value is string => value !== undefined,
  );
  const bounds: { min?: string; max?: string } = {};
  if (mins.length > 0) bounds.min = mins.reduce((later, day) => (day > later ? day : later));
  if (maxes.length > 0) bounds.max = maxes.reduce((earlier, day) => (day < earlier ? day : earlier));
  return bounds;
}
