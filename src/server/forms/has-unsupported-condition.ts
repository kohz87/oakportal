import { classifyFieldRule } from "./rules/classify-field-rule";

// True when a stored show or hide rule cannot be checked (malformed, an unknown operator, or, when the form's question keys
// are given, one that points at a question that is not there). The builder and the staff preview warn, publishing is refused.
export function hasUnsupportedCondition(raw: unknown, fieldKeys?: ReadonlySet<string>): boolean {
  const result = classifyFieldRule(raw, fieldKeys);
  return result !== "none" && result !== "supported";
}
