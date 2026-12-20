// The earliest or latest day allowed by a date question's relative rule: the other date question, moved by months and days.
// Undefined when the rule is not set, the other question has no real day, or the result is outside years 0100 to 9999.
import { addMonthsClamped } from "@/lib/deadlines/add-months-clamped";
import { shiftDayKey } from "@/lib/deadlines/shift-day-key";
import type { FieldValidation } from "@/lib/forms/validation/field-validation";
import { isRealDayKey } from "@/lib/time/is-real-day-key";
import { dayOffset } from "./day-offset";

export function relativeDayBound(rules: FieldValidation, side: "min" | "max", answers: Record<string, unknown>): string | undefined {
  const keyRaw: unknown = side === "min" ? rules.minDateFieldKey : rules.maxDateFieldKey;
  const key = typeof keyRaw === "string" ? keyRaw.trim() : "";
  if (key === "") return undefined;
  const reference = answers[key];
  if (typeof reference !== "string" || !isRealDayKey(reference)) return undefined;
  const monthsRaw: unknown = side === "min" ? rules.minDateOffsetMonths : rules.maxDateOffsetMonths;
  const months = typeof monthsRaw === "number" && Number.isFinite(monthsRaw) ? Math.trunc(monthsRaw) : 0;
  const shifted = months === 0 ? reference : addMonthsClamped(reference, months);
  const result = shiftDayKey(shifted, dayOffset(rules, side, answers));
  const year = Number(result.slice(0, 4));
  if (!isRealDayKey(result) || year < 100 || year > 9999) return undefined;
  return result;
}
