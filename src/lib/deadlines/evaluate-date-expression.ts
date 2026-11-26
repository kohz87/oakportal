import { applyBusinessDayAdjustment } from "./apply-business-day-adjustment";
import { businessDayFromEnd } from "./business-day-from-end";
import { businessDayFromStart } from "./business-day-from-start";
import { dayOfMonth } from "./day-of-month";
import { evaluateFixedDate } from "./evaluate-fixed-date";
import { evaluateOperation } from "./evaluate-operation";
import { evaluateSource } from "./evaluate-source";
import { MissingDeadlineInputError } from "./missing-deadline-input-error";
import type { MilestoneExpression } from "./date-expression-schema";
import type { DateOnly, EngineContext } from "./types";

// Evaluates one stored expression for the current cycle. COALESCE returns the first candidate that
// has every input it needs, and reports the last missing input when none does.
export function evaluateDateExpression(expression: MilestoneExpression, ctx: EngineContext): DateOnly {
  switch (expression.kind) {
    case "DAY_OF_MONTH":
      return dayOfMonth(ctx.cycle.start, expression.day);
    case "BUSINESS_DAY_FROM_START":
      return businessDayFromStart(ctx.cycle.start, ctx.cycle.end, expression.ordinal, ctx.holidays);
    case "BUSINESS_DAY_FROM_END":
      return businessDayFromEnd(ctx.cycle.start, ctx.cycle.end, expression.ordinal, ctx.holidays);
    case "RELATIVE_TO_SOURCE":
    case "ADD":
    case "ADD_CALENDAR_DAYS":
    case "ADD_BUSINESS_DAYS":
    case "ADD_MONTHS":
    case "ADD_MONTHS_MONTH_END":
      return evaluateOperation(expression, ctx);
    case "FIXED_DATE_IN_ASSESSMENT_YEAR":
    case "FIXED_DATE_FROM_SOURCE_YEAR":
      return evaluateFixedDate(expression, ctx);
    case "ADJUST_BUSINESS_DAY":
      return applyBusinessDayAdjustment(ctx.cycle.start, expression.adjustment, ctx);
    case "SOURCE":
      return evaluateSource(expression.source, ctx);
    case "COALESCE":
      return evaluateCoalesce(expression.candidates, ctx);
  }
}

function evaluateCoalesce(candidates: MilestoneExpression[], ctx: EngineContext): DateOnly {
  let lastMissing: MissingDeadlineInputError | null = null;
  for (const candidate of candidates) {
    try {
      return evaluateDateExpression(candidate, ctx);
    } catch (error) {
      if (!(error instanceof MissingDeadlineInputError)) throw error;
      lastMissing = error;
    }
  }
  throw lastMissing ?? new MissingDeadlineInputError("COALESCE has no candidate");
}
