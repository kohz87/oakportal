import { SIMPLE_SOURCE_OPTIONS } from "./simple-expression-draft";
import { simpleExpressionFrom } from "./simple-expression-from";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// A plain sentence for a stored date rule, for read-only views.
export function describeExpression(stored: unknown): string {
  const simple = simpleExpressionFrom(stored);
  if (simple === null) return "Custom date rule (advanced)";
  const sourceLabel = SIMPLE_SOURCE_OPTIONS.find((option) => option.value === simple.source)?.label ?? "";
  switch (simple.kind) {
    case "DAY_OF_MONTH":
      return "Day " + simple.day + " of the month";
    case "FIXED_DATE_IN_ASSESSMENT_YEAR":
      return simple.day + " " + MONTHS[Number(simple.month) - 1] + " in the year of assessment";
    case "ADD_CALENDAR_DAYS":
      return sourceLabel + " + " + simple.amount + " days";
    case "ADD_MONTHS_MONTH_END":
      return sourceLabel + " + " + simple.amount + " months (a month end stays a month end)";
  }
  return "Custom date rule (advanced)";
}
