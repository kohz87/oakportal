import { addCalendarDays } from "./add-calendar-days";
import { addMonthsClamped } from "./add-months-clamped";
import { compareDateOnly } from "./compare-date-only";
import { periodStepMonths } from "./period-step-months";
import type { RecurrenceDefinition } from "./recurrence-schema";
import type { CycleWindow } from "./types";

// Splits the requested range into cycles that start on the range start and step by the recurrence.
// The last cycle is cut at the range end. ONE_TIME is the whole range as one cycle.
export function resolveCycles(recurrence: RecurrenceDefinition, range: CycleWindow): CycleWindow[] {
  if (recurrence.kind === "ONE_TIME") return [range];
  const step = periodStepMonths(recurrence);
  const cycles: CycleWindow[] = [];
  for (let index = 0; ; index += 1) {
    const start = addMonthsClamped(range.start, index * step);
    if (compareDateOnly(start, range.end) > 0) break;
    const nextStart = addMonthsClamped(range.start, (index + 1) * step);
    const naturalEnd = addCalendarDays(nextStart, -1);
    const end = compareDateOnly(naturalEnd, range.end) < 0 ? naturalEnd : range.end;
    cycles.push({ start, end });
  }
  return cycles;
}
