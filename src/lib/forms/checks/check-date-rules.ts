// Checks a typed date against a date question's bounds. Returns the plain message for the first problem, or null when the
// date is fine (a blank answer is not checked here: requiredness is decided elsewhere). A partial draft skips the minimum.
import type { FieldValidation } from "@/lib/forms/validation/field-validation";
import { formatDayKey } from "@/lib/time/format-day-key";
import { isRealDayKey } from "@/lib/time/is-real-day-key";
import { dateBounds } from "./date-bounds";

export function checkDateRules(
  rules: FieldValidation,
  text: string,
  answers: Record<string, unknown>,
  today: string,
  partial?: boolean,
): string | null {
  const value = text.trim();
  if (value === "") return null;
  if (!isRealDayKey(value)) return "Enter a real date, for example 25 Nov 2026.";
  const { min, max } = dateBounds(rules, answers, today);
  if (!partial && min !== undefined && value < min) return "Choose " + formatDayKey(min) + " or later.";
  if (max !== undefined && value > max) return "Choose " + formatDayKey(max) + " or earlier.";
  return null;
}
