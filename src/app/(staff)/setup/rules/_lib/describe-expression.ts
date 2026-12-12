import { isRecord } from "@/lib/db/is-record";
import { SIMPLE_SOURCE_OPTIONS } from "./simple-expression-draft";
import { simpleExpressionFrom } from "./simple-expression-from";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// A plain sentence for a stored date rule, for read-only views. The reviewed presets count from the end of the obligation's
// period, which the simple editor cannot pick; it reads as "Period end" here.
export function describeExpression(stored: unknown): string {
  const fromPeriodEnd = isRecord(stored) && isRecord(stored.source) && stored.source.kind === "OBLIGATION_PERIOD_END";
  const simple = simpleExpressionFrom(fromPeriodEnd ? { ...stored, source: { kind: "CYCLE_END" } } : stored);
  if (simple === null) return "Custom date rule (advanced)";
  const sourceLabel = fromPeriodEnd ? "Period end" : (SIMPLE_SOURCE_OPTIONS.find((option) => option.value === simple.source)?.label ?? "");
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
