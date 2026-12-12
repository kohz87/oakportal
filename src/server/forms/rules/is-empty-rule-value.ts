// Whether an answer counts as empty for a show or hide rule. A port of Oakcloud's isEmptyValue: blank text, an empty list
// (or a list of empty items), a date-time answer with no time, or an answer object whose value is empty.
export function isEmptyRuleValue(value: unknown): boolean {
  const isRecord = (item: unknown): item is Record<string, unknown> => !!item && typeof item === "object" && !Array.isArray(item);
  if (value === null || value === undefined) return true;
  if (typeof value === "string") return value.trim().length === 0;
  if (Array.isArray(value)) return value.length === 0 || value.every((item) => isEmptyRuleValue(item));
  if (isRecord(value) && "time" in value && "timezone" in value) return isEmptyRuleValue(value.time);
  if (isRecord(value) && "value" in value) return isEmptyRuleValue(value.value);
  return false;
}
