import type { OakDocCondition } from "./oak-doc-types";

const EMPTY_WORDS = new Set(["", "0", "false", "no", "null", "undefined"]);

// Whether a condition holds for the values. "Has a value" is false for blank, "No", "0" and an amount of nothing such as "S$0.00".
export function evaluateCondition(condition: OakDocCondition, values: Readonly<Record<string, string>>): boolean {
  const actual = Object.hasOwn(values, condition.field) ? (values[condition.field] ?? "") : "";
  if (condition.operator === "equals") return actual === (condition.value ?? "");
  if (condition.operator === "notEquals") return actual !== (condition.value ?? "");
  const normalised = actual.trim().toLowerCase();
  if (EMPTY_WORDS.has(normalised)) return false;
  const digits = normalised.replace(/^[a-z$\s]*/, "").replace(/,/g, "");
  return !(/^[0.]+$/.test(digits) && /0/.test(digits));
}
