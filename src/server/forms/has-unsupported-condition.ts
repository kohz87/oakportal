import { parseFieldCondition } from "./parse-field-condition";

// True when a stored condition is set but is one Oakportal cannot apply (an imported Oakcloud condition, for example).
// Such a question would otherwise read as "Always shown", so the builder and the staff preview warn about it.
// An empty object or an empty rule list is no condition at all (Oakcloud reads them that way too).
export function hasUnsupportedCondition(raw: unknown): boolean {
  if (raw === null || raw === undefined) return false;
  if (typeof raw === "object" && !Array.isArray(raw)) {
    const rules = (raw as { rules?: unknown }).rules;
    if (Object.keys(raw).length === 0 || (Array.isArray(rules) && rules.length === 0)) return false;
  }
  return parseFieldCondition(raw) === null;
}
