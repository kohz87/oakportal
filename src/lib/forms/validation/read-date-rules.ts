// The date rules of a date field: fixed bounds (YYYY-MM-DD or today), bounds from another field's date, and day or month
// offsets. A bound must be a real calendar date; a day offset outside -3650 to 3650 falls back to 0.
import { readInt } from "@/lib/forms/read-json/read-int";
import { readText } from "@/lib/forms/read-json/read-text";
import { readConditionalOffset } from "@/lib/forms/validation/read-conditional-offset";
import type { DateRules } from "@/lib/forms/validation/field-validation";

export function readDateRules(v: Record<string, unknown>): DateRules {
  // "today" in any case is stored in lower case; a date must exist (2026-02-30 is dropped).
  const bound = (raw: unknown): string | null => {
    if (typeof raw !== "string") return null;
    const text = raw.trim().toLowerCase();
    if (text === "today") return text;
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
    if (!match) return null;
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    const date = new Date(0);
    date.setUTCFullYear(year, month, day);
    const real = date.getUTCFullYear() === year && date.getUTCMonth() === month && date.getUTCDate() === day;
    return real ? text : null;
  };
  const dayOffset = (raw: unknown): number => readInt(raw, { min: -3650, max: 3650, over: "drop" }) ?? 0;
  const monthOffset = (raw: unknown): number =>
    readInt(raw, { min: -120, max: 120, over: "drop" }) ?? 0;
  return {
    minDate: bound(v.minDate),
    maxDate: bound(v.maxDate),
    minDateFieldKey: readText(v.minDateFieldKey, 120, "drop"),
    maxDateFieldKey: readText(v.maxDateFieldKey, 120, "drop"),
    minDateOffsetDays: dayOffset(v.minDateOffsetDays),
    maxDateOffsetDays: dayOffset(v.maxDateOffsetDays),
    minDateOffsetMonths: monthOffset(v.minDateOffsetMonths),
    maxDateOffsetMonths: monthOffset(v.maxDateOffsetMonths),
    minDateOffsetDaysWhen: readConditionalOffset(v.minDateOffsetDaysWhen),
    maxDateOffsetDaysWhen: readConditionalOffset(v.maxDateOffsetDaysWhen),
  };
}
