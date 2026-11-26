import { ValidationError } from "@/lib/errors";
import { singaporeDayKey } from "./singapore-day-key";
import type { ComputeOccurrenceInput, CycleWindow, EngineContext, NormalizedMilestone } from "./types";
import { holidaySet } from "./holiday-set";

// The evaluation context for one cycle. Holidays and milestones are shared across cycles.
export function buildEngineContext(
  input: ComputeOccurrenceInput,
  cycle: CycleWindow,
  milestones: NormalizedMilestone[],
): EngineContext {
  const fye = input.financialYearEnd;
  if (fye && (!Number.isInteger(fye.day) || fye.day < 1 || fye.day > 31 || !Number.isInteger(fye.month) || fye.month < 1 || fye.month > 12)) {
    throw new ValidationError("Financial year end must be a real day and month");
  }
  return {
    cycle,
    yearOfAssessment: Number(cycle.end.slice(0, 4)) + 1,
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
