import { adjustToBusinessDay } from "./adjust-to-business-day";
import { singaporeDayKey } from "./singapore-day-key";
import { singaporeMidnight } from "./singapore-midnight";
import type { BusinessDayAdjustmentMode, DateOnly, EngineContext } from "./types";

// Moves a date onto a business day when it falls on a weekend or holiday. NONE returns it unchanged.
export function applyBusinessDayAdjustment(value: DateOnly, mode: BusinessDayAdjustmentMode, ctx: EngineContext): DateOnly {
  if (mode === "NONE") return value;
  const adjusted = adjustToBusinessDay(singaporeMidnight(value), mode, ctx.holidayDates, ctx.weekendDays);
  return singaporeDayKey(adjusted);
}
