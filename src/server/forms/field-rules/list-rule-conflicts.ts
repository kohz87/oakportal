// Lists the plain problem with each rule that cannot work as given (a minimum above its maximum, an offset with no date question,
// a date that depends on itself, a value out of range). Only the checks that fit the answer type run. Returns the message per
// rule key; an empty object means no conflict. The caller passes only the keys being saved, so an imported value is not blamed.
import { readNumberText } from "@/lib/forms/checks/read-number-text";
import { isRealDayKey } from "@/lib/time/is-real-day-key";

export function listRuleConflicts(
  rules: Record<string, unknown>,
  inputType: string | null,
  fieldKey: string,
  dateFieldKeys: readonly string[],
): Record<string, string> {
  const out: Record<string, string> = {};
  const num = (key: string): number | null => (typeof rules[key] === "number" ? (rules[key] as number) : null);
  const txt = (key: string): string => (typeof rules[key] === "string" ? (rules[key] as string).trim() : "");
  const textLike = inputType === null || inputType === "text" || inputType === "email" || inputType === "phone";

  if (textLike) {
    const minLength = num("minLength");
    const maxLength = num("maxLength");
    if (minLength !== null && (minLength < 0 || minLength > 5000)) out.minLength = "The shortest length must be from 0 to 5000.";
    if (maxLength !== null && (maxLength < 1 || maxLength > 5000)) out.maxLength = "The longest length must be from 1 to 5000.";
    if (minLength !== null && maxLength !== null && minLength > maxLength) out.minLength = "The shortest length is above the longest.";
  }
  if (inputType === "number") {
    const min = num("min");
    const max = num("max");
    const equal = num("equal");
    if (min !== null && max !== null && min > max) out.min = "The smallest number is above the largest.";
    if (equal !== null && ((min !== null && equal < min) || (max !== null && equal > max))) {
      out.equal = "The exact number is outside the smallest or largest number.";
    }
    if (txt("defaultValue") !== "" && readNumberText(txt("defaultValue")) === null) out.defaultValue = "Use a number for the default.";
  }
  if (inputType === "date") {
    const minDate = txt("minDate");
    const maxDate = txt("maxDate");
    if (isRealDayKey(minDate) && isRealDayKey(maxDate) && minDate > maxDate) out.minDate = "The earliest date is after the latest date.";
    for (const side of ["min", "max"] as const) {
      const key = side + "DateFieldKey";
      const reference = txt(key);
      if (reference === "" && (num(side + "DateOffsetDays") ?? 0) !== 0) out[side + "DateOffsetDays"] = "Pick the date question this offset counts from.";
      if (reference === "" && (num(side + "DateOffsetMonths") ?? 0) !== 0) out[side + "DateOffsetMonths"] = "Pick the date question this offset counts from.";
      if (reference === fieldKey && reference !== "") out[key] = "A date cannot depend on itself.";
      else if (reference !== "" && !dateFieldKeys.includes(reference)) out[key] = "Pick a date question from this form.";
    }
    if (txt("defaultValue") !== "" && !isRealDayKey(txt("defaultValue"))) out.defaultValue = "Use a real date, for example 2026-12-31.";
  }
  if (inputType === "phone" && typeof rules.phoneDefaultCountryCode === "string" && !/^\+\d{1,4}$/.test(rules.phoneDefaultCountryCode)) {
    out.phoneDefaultCountryCode = "Use a country code such as +65.";
  }
  const size = num("maxFileSizeMb");
  if (size !== null && (size < 1 || size > 25)) out.maxFileSizeMb = "The largest file must be from 1 to 25 MB.";
  if (Array.isArray(rules.allowedMimeTypes) && rules.allowedMimeTypes.length > 20) out.allowedMimeTypes = "Pick up to 20 file types.";
  return out;
}
