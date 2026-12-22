import { evaluateFieldRule } from "@/server/forms/rules/evaluate-field-rule";

export interface ConditionOutcome {
  met: boolean;
  // Plain words for run history when the conditions are not met or cannot be read. Null when met.
  reason: string | null;
}

// Operators an automation may use. Anything else (the visibility ones, or a made-up one) cannot be checked, so the automation does not run.
const ALLOWED_OPERATORS: readonly string[] = ["equals", "not_equals", "contains", "is_empty", "not_empty"];

// Checks an automation's conditions (ConditionModel shape) against the run's facts. {} means always. Groups are joined with or; the rules of a
// group with and or or. A group with no rules is dropped. Fails closed: a condition that cannot be read or checked is not met.
export function evaluateAutomationConditions(conditions: unknown, facts: Record<string, unknown>, labels: Record<string, string> = {}): ConditionOutcome {
  const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
  const unreadable: ConditionOutcome = { met: false, reason: "Conditions not met: the conditions could not be read." };
  if (!isRecord(conditions)) return unreadable;
  if (Object.keys(conditions).length === 0) return { met: true, reason: null };
  if (!Array.isArray(conditions.groups)) return unreadable;

  let firstFalse: string | null = null;
  const groupResults: boolean[] = [];
  for (const rawGroup of conditions.groups) {
    if (!isRecord(rawGroup) || (rawGroup.logic !== "and" && rawGroup.logic !== "or") || !Array.isArray(rawGroup.rules)) return unreadable;
    const rules = rawGroup.rules.filter(isRecord);
    if (rules.length !== rawGroup.rules.length) return unreadable;
    if (rules.length === 0) continue;
    const ruleResults = rules.map((rule) => {
      if (typeof rule.fieldKey !== "string" || rule.fieldKey === "" || typeof rule.operator !== "string" || !ALLOWED_OPERATORS.includes(rule.operator)) {
        return "unreadable" as const;
      }
      const value = typeof rule.value === "string" ? rule.value : "";
      const typed = rule.typed;
      const expected = typed !== undefined && (typeof typed === "number" || typeof typed === "boolean") && String(typed) === value ? typed : value;
      const passed = evaluateFieldRule({ fieldKey: rule.fieldKey, operator: rule.operator, value: expected }, facts);
      if (!passed && firstFalse === null) firstFalse = rule.fieldKey;
      return passed;
    });
    if (ruleResults.includes("unreadable")) return unreadable;
    const groupMet = rawGroup.logic === "or" ? ruleResults.some(Boolean) : ruleResults.every(Boolean);
    groupResults.push(groupMet);
  }
  if (groupResults.length === 0) return { met: true, reason: null };
  if (groupResults.some(Boolean)) return { met: true, reason: null };
  const key = firstFalse === null ? null : String(firstFalse);
  const label = key === null ? "the conditions" : (labels[key] ?? key.replace(/^answer\./, ""));
  return { met: false, reason: "Conditions not met: " + label + " did not match." };
}
