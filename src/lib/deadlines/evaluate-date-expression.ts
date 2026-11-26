import { applyBusinessDayAdjustment } from "./apply-business-day-adjustment";
import { businessDayFromEnd } from "./business-day-from-end";
import { businessDayFromStart } from "./business-day-from-start";
import { dayOfMonth } from "./day-of-month";
import { evaluateCoalesce } from "./evaluate-coalesce";
import { evaluateFixedDate } from "./evaluate-fixed-date";
import { evaluateOperation } from "./evaluate-operation";
import { evaluateSource } from "./evaluate-source";
import type { MilestoneExpression } from "./date-expression-schema";
import type { DateOnly, EngineContext } from "./types";

// Evaluates one stored expression for the current cycle.
export function evaluateDateExpression(expression: MilestoneExpression, ctx: EngineContext): DateOnly {
  switch (expression.kind) {
    case "DAY_OF_MONTH":
      return dayOfMonth(ctx.cycle.start, expression.day);
    case "BUSINESS_DAY_FROM_START":
      return businessDayFromStart(ctx.cycle.start, ctx.cycle.end, expression.ordinal, ctx.holidays, ctx.weekendDays);
    case "BUSINESS_DAY_FROM_END":
      return businessDayFromEnd(ctx.cycle.start, ctx.cycle.end, expression.ordinal, ctx.holidays, ctx.weekendDays);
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
