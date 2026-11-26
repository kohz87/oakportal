import { addBusinessDays } from "./add-business-days";
import { addCalendarDays } from "./add-calendar-days";
import type { OffsetUnit } from "./date-expression-schema";
import type { DateOnly, EngineContext } from "./types";

// Moves a date by calendar or business days. Business days use the cycle's holiday set.
export function applyOffset(base: DateOnly, amount: number, unit: OffsetUnit, ctx: EngineContext): DateOnly {
  return unit === "CALENDAR_DAY" ? addCalendarDays(base, amount) : addBusinessDays(base, amount, ctx.holidays, ctx.weekendDays);
}
