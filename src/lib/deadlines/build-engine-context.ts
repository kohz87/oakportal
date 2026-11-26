import { ValidationError } from "@/lib/errors";
import { singaporeDayKey } from "./singapore-day-key";
import type { ComputeOccurrenceInput, CycleWindow, EngineContext, NormalizedMilestone } from "./types";
import { holidaySet } from "./holiday-set";

const DEFAULT_WEEKEND_DAYS: readonly number[] = [0, 6];

// The evaluation context for one cycle. Holidays and milestones are shared across cycles.
export function buildEngineContext(
  input: ComputeOccurrenceInput,
  cycle: CycleWindow,
  milestones: NormalizedMilestone[],
): EngineContext {
  const fye = input.financialYearEnd;
  const period = input.obligationPeriod;
  if (fye && (!Number.isInteger(fye.day) || fye.day < 1 || fye.day > 31 || !Number.isInteger(fye.month) || fye.month < 1 || fye.month > 12)) {
    throw new ValidationError("Financial year end must be a real day and month");
  }
  return {
    cycle,
    yearOfAssessment: period?.yearOfAssessment ?? Number(cycle.end.slice(0, 4)) + 1,
    obligationPeriod: period ? { start: singaporeDayKey(period.start), end: singaporeDayKey(period.end) } : null,
    weekendDays: input.weekendDays ?? DEFAULT_WEEKEND_DAYS,
    parameters: input.parameterValues,
    financialYearEnd: fye,
    incorporationDate: input.incorporationDate ? singaporeDayKey(input.incorporationDate) : null,
    holidays: holidaySet(input.holidays),
    holidayDates: input.holidays,
    milestones: new Map(milestones.map((milestone) => [milestone.key, milestone])),
    resolved: new Map(),
    inProgress: new Set(),
  };
}
