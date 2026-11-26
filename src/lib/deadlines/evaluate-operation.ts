import { addBusinessDays } from "./add-business-days";
import { addCalendarDays } from "./add-calendar-days";
import { addMonthsClamped } from "./add-months-clamped";
import { addMonthsMonthEnd } from "./add-months-month-end";
import { applyOffset } from "./apply-offset";
import type { OperationExpression, DateSource } from "./date-expression-schema";
import { evaluateSource } from "./evaluate-source";
import { resolveIntegerOperand } from "./resolve-integer-operand";
import type { DateOnly, EngineContext } from "./types";

// Date arithmetic. With no source the base is the cycle start, as in the stored expression language.
export function evaluateOperation(expression: OperationExpression, ctx: EngineContext): DateOnly {
  switch (expression.kind) {
    case "RELATIVE_TO_SOURCE":
      return applyOffset(evaluateSource(expression.source, ctx), resolveIntegerOperand(expression.offset, ctx), expression.unit, ctx);
    case "ADD":
      return applyOffset(baseOf(expression.source, ctx), resolveIntegerOperand(expression.offset, ctx), expression.unit, ctx);
    case "ADD_CALENDAR_DAYS":
      return addCalendarDays(baseOf(expression.source, ctx), resolveIntegerOperand(expression.amount, ctx));
    case "ADD_BUSINESS_DAYS":
      return addBusinessDays(baseOf(expression.source, ctx), resolveIntegerOperand(expression.amount, ctx), ctx.holidays);
    case "ADD_MONTHS":
      return addMonthsClamped(baseOf(expression.source, ctx), resolveIntegerOperand(expression.amount, ctx));
    case "ADD_MONTHS_MONTH_END":
      return addMonthsMonthEnd(baseOf(expression.source, ctx), resolveIntegerOperand(expression.amount, ctx));
  }
}

function baseOf(source: DateSource | undefined, ctx: EngineContext): DateOnly {
  return source ? evaluateSource(source, ctx) : ctx.cycle.start;
}
