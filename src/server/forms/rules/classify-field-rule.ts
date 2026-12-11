export type FieldRuleClass =
  | "none"
  | "supported"
  | "not-a-rule"
  | "no-question"
  | "unknown-operator"
  | "bad-value"
  | "bad-rules"
  | "missing-question"
  | "too-deep";

const OPERATORS = new Set(["equals", "not_equals", "contains", "is_empty", "not_empty", "is_visible", "is_not_visible"]);
const MAX_DEPTH = 10;

// Says whether a show or hide rule can be evaluated. "none" = no rule; "supported" = can be checked; any other value is
// a reason the rule cannot be checked. When fieldKeys is given, a rule that points at a question not in the set is
// "missing-question". Pure, so the lead can count live rules with it.
export function classifyFieldRule(condition: unknown, fieldKeys?: ReadonlySet<string>): FieldRuleClass {
  const isRecord = (item: unknown): item is Record<string, unknown> => !!item && typeof item === "object" && !Array.isArray(item);

  const checkNode = (node: Record<string, unknown>, depth: number): FieldRuleClass => {
    if (depth > MAX_DEPTH) return "too-deep";

    if (node.rules !== undefined) {
      if (!Array.isArray(node.rules)) return "bad-rules";
      if (depth > 0 && node.rules.length === 0) return "bad-rules";
      if (!node.rules.every(isRecord)) return "bad-rules";
      if (node.logic !== undefined && node.logic !== "and" && node.logic !== "or") return "bad-rules";
      for (const child of node.rules as Record<string, unknown>[]) {
        const childClass = checkNode(child, depth + 1);
        if (childClass !== "supported") return childClass;
      }
      return "supported";
    }

    const fieldKey = node.fieldKey;
    if (typeof fieldKey !== "string" || fieldKey === "") return "no-question";
    const isSimple = typeof node.equals === "string" && node.operator === undefined;
    if (!isSimple) {
      if (typeof node.operator !== "string" || !OPERATORS.has(node.operator)) return "unknown-operator";
      const value = node.value;
      const valueOk = value === undefined || value === null || typeof value === "string" || typeof value === "number" || typeof value === "boolean";
      if (!valueOk) return "bad-value";
    }
    if (fieldKeys && !fieldKeys.has(fieldKey)) return "missing-question";
    return "supported";
  };

  if (condition === null || condition === undefined) return "none";
  if (!isRecord(condition)) return "not-a-rule";
  if (Object.keys(condition).length === 0) return "none";
  if (Array.isArray(condition.rules) && condition.rules.length === 0) return "none";
  return checkNode(condition, 0);
}
