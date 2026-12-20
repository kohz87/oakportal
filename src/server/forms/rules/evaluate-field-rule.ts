import { isEmptyRuleValue } from "./is-empty-rule-value";

export interface RuleTarget {
  key: string;
  condition?: unknown;
}

// Whether a question is shown, given the answers so far. True means shown. Follows Oakcloud's evaluateCondition, and also
// reads Oakportal's own { fieldKey, equals } shape. Anything it cannot read counts as shown; classifyFieldRule reports those.
export function evaluateFieldRule(
  condition: unknown,
  answers: Record<string, unknown>,
  fields: readonly RuleTarget[] = [],
  active: ReadonlySet<string> = new Set<string>(),
): boolean {
  const isRecord = (item: unknown): item is Record<string, unknown> => !!item && typeof item === "object" && !Array.isArray(item);
  // An answer object with a text value is compared by that text; choice lists are compared item by item the same way.
  const unwrap = (value: unknown): unknown => (isRecord(value) && typeof value.value === "string" ? value.value : value);

  if (!condition || !isRecord(condition)) return true;

  if (Array.isArray(condition.rules)) {
    const entries = condition.rules.filter(isRecord);
    if (entries.length === 0) return true;
    const test = (rule: Record<string, unknown>) => evaluateFieldRule(rule, answers, fields, active);
    return condition.logic === "or" ? entries.some(test) : entries.every(test);
  }

  const fieldKey = condition.fieldKey;
  if (typeof fieldKey !== "string" || fieldKey === "") return true;

  const actual = unwrap(Object.hasOwn(answers, fieldKey) ? answers[fieldKey] : undefined);

  // Oakportal's own simple rule: a choice list matches when it includes the value.
  if (typeof condition.equals === "string" && condition.operator === undefined) {
    return Array.isArray(actual) ? actual.map((item) => unwrap(item)).includes(condition.equals) : actual === condition.equals;
  }

  const operator = condition.operator;
  if (typeof operator !== "string" || operator === "") return true;
  const expected = condition.value;

  switch (operator) {
    case "equals":
      return actual === expected;
    case "not_equals":
      return !isEmptyRuleValue(actual) && actual !== expected;
    case "contains":
      if (Array.isArray(actual)) return actual.map((item) => unwrap(item)).includes(expected);
      if (typeof actual === "string" && typeof expected === "string") {
        return actual.toLowerCase().includes(expected.toLowerCase());
      }
      return false;
    case "is_empty":
      return isEmptyRuleValue(actual);
    case "not_empty":
      return !isEmptyRuleValue(actual);
    case "is_visible":
    case "is_not_visible": {
      const target = fields.find((field) => field.key === fieldKey);
      let targetShown = true;
      if (target) {
        // A question whose own rule leads back to itself is treated as hidden, as Oakcloud does.
        targetShown = active.has(fieldKey)
          ? false
          : evaluateFieldRule(target.condition, answers, fields, new Set([...active, fieldKey]));
      }
      return operator === "is_visible" ? targetShown : !targetShown;
    }
    default:
      return true;
  }
}
