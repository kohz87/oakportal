import { assertApplicabilitySupported } from "./assert-applicability-supported";
import { buildEngineContext } from "./build-engine-context";
import { normalizeMilestones } from "./normalize-milestones";
import { occurrenceForCycle } from "./occurrence-for-cycle";
import { recurrenceSchema } from "./recurrence-schema";
import { resolveCycles } from "./resolve-cycles";
import { singaporeDayKey } from "./singapore-day-key";
import { compareDateOnly } from "./compare-date-only";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { ValidationError } from "@/lib/errors";
import type { ComputeOccurrenceInput, ComputedOccurrence } from "./types";

// The deadline date engine. For each cycle of the requested range (cycles follow the rule's recurrence,
// starting at periodStart) it evaluates every active milestone and returns the due dates.
// Pure: no database, no clock, no process time zone. Dates are Singapore dates.
export function computeOccurrenceDates(input: ComputeOccurrenceInput): ComputedOccurrence[] {
  const start = singaporeDayKey(input.periodStart);
  const end = singaporeDayKey(input.periodEnd);
  if (compareDateOnly(start, end) > 0) throw new ValidationError("Period start must be on or before period end");
  const recurrence = parseOrThrow(recurrenceSchema, input.ruleVersion.recurrence);
  assertApplicabilitySupported(input.ruleVersion.applicability);
  const milestones = normalizeMilestones(input.ruleVersion.milestoneTemplates, input.ruleVersion.businessDayAdjustment);
  // An obligation period is one cycle by definition; the rule's recurrence does not split it.
  const cycles = input.obligationPeriod ? [{ start, end }] : resolveCycles(recurrence, { start, end });
  return cycles.map((cycle) =>
    occurrenceForCycle(cycle, milestones, buildEngineContext(input, cycle, milestones)),
  );
}
