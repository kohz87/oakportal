import { classifyFieldRule } from "./classify-field-rule";

export interface RuleQuestion {
  key: string;
  label: string | null;
  options?: unknown;
}

// Plain words for a rule the checker can read, e.g. Shown when 'Type of company' is 'Private company'. Null when the rule
// is missing or cannot be checked. Option labels are used for choice answers, so no stored value or rule code reaches the screen.
export function describeFieldRule(condition: unknown, questions: readonly RuleQuestion[]): string | null {
  const keys = new Set(questions.map((question) => question.key));
  if (classifyFieldRule(condition, keys) !== "supported") return null;

  const isRecord = (item: unknown): item is Record<string, unknown> => !!item && typeof item === "object" && !Array.isArray(item);
  const quote = (text: string) => "'" + text + "'";

  // Options are a bare list of texts, a list of { label, value, childOptions }, or { choices: texts }; searched recursively.
  const flattenOptions = (options: unknown): { label: string; value: string }[] => {
    const found: { label: string; value: string }[] = [];
    const visit = (list: unknown) => {
      if (!Array.isArray(list)) return;
      for (const item of list) {
        if (typeof item === "string") {
          found.push({ label: item, value: item });
        } else if (isRecord(item)) {
          if (item.value !== undefined && item.value !== null) {
            found.push({ label: typeof item.label === "string" ? item.label : String(item.value), value: String(item.value) });
          }
          visit(item.childOptions);
        }
      }
    };
    if (isRecord(options)) visit(options.choices);
    else visit(options);
    return found;
  };

  const questionFor = (key: string): RuleQuestion | undefined => questions.find((question) => question.key === key);
  const nameOf = (key: string) => {
    const label = questionFor(key)?.label;
    return quote(label && label.trim() ? label : "Untitled question");
  };
  const valueText = (key: string, value: unknown) => {
    const wanted = value === undefined || value === null ? "" : String(value);
    const match = flattenOptions(questionFor(key)?.options).find((option) => option.value === wanted);
    return quote(match ? match.label : wanted);
  };

  const describeLeaf = (node: Record<string, unknown>): string => {
    const key = String(node.fieldKey);
    const name = nameOf(key);
    if (node.operator === undefined) return name + " is " + valueText(key, node.equals);
    switch (node.operator) {
      case "equals":
        return name + " is " + valueText(key, node.value);
      case "not_equals":
        return name + " is answered and is not " + valueText(key, node.value);
      case "contains":
        return name + " includes " + valueText(key, node.value);
      case "is_empty":
        return name + " has no answer";
      case "not_empty":
        return name + " has an answer";
      case "is_visible":
        return name + " is shown";
      default:
        return name + " is not shown";
    }
  };

  const describeNode = (node: Record<string, unknown>): string => {
    if (!Array.isArray(node.rules)) return describeLeaf(node);
    const joiner = node.logic === "or" ? " or " : " and ";
    return (node.rules as Record<string, unknown>[])
      .map((child) => {
        const text = describeNode(child);
        return Array.isArray(child.rules) && child.rules.length >= 2 ? "(" + text + ")" : text;
      })
      .join(joiner);
  };

  if (!isRecord(condition)) return null;
  return "Shown when " + describeNode(condition);
}
