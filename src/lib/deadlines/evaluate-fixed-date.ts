import { fixedDateFromSourceYear } from "./fixed-date-from-source-year";
import type { FixedDateExpression } from "./date-expression-schema";
import { evaluateSource } from "./evaluate-source";
import type { DateOnly, EngineContext } from "./types";

// Fixed calendar dates. The assessment year is the year after the period end (normal YA).
export function evaluateFixedDate(expression: FixedDateExpression, ctx: EngineContext): DateOnly {
  if (expression.kind === "FIXED_DATE_IN_ASSESSMENT_YEAR") {
    const yearStart = String(ctx.yearOfAssessment).padStart(4, "0") + "-01-01";
    return fixedDateFromSourceYear(yearStart, 0, expression.month, expression.day);
  }
  const base = evaluateSource(expression.source, ctx);
  return fixedDateFromSourceYear(base, expression.yearOffset, expression.month, expression.day);
}
