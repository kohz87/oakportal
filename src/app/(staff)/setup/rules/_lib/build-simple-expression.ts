import { parseWholeNumber } from "./parse-whole-number";
import type { SimpleExpressionDraft } from "./simple-expression-draft";
import { toDateSource } from "./to-date-source";

// The stored date rule for the simple fields, or null when a number is missing or out of range.
export function buildSimpleExpression(draft: SimpleExpressionDraft): Record<string, unknown> | null {
  const day = parseWholeNumber(draft.day, 1, 31);
  const month = parseWholeNumber(draft.month, 1, 12);
  if (draft.kind === "DAY_OF_MONTH") return day === null ? null : { kind: "DAY_OF_MONTH", day };
  if (draft.kind === "FIXED_DATE_IN_ASSESSMENT_YEAR") {
    return day === null || month === null ? null : { kind: "FIXED_DATE_IN_ASSESSMENT_YEAR", month, day };
  }
  const amount = parseWholeNumber(draft.amount, -3660, 3660);
  if (amount === null) return null;
  return { kind: draft.kind, source: toDateSource(draft.source), amount };
}
