import { assertApplicabilitySupported } from "./assert-applicability-supported";
import { buildEngineContext } from "./build-engine-context";
import { normalizeMilestones } from "./normalize-milestones";
import { occurrenceForCycle } from "./occurrence-for-cycle";
import { recurrenceSchema } from "./recurrence-schema";
import { resolveCycles } from "./resolve-cycles";
import { singaporeDateOnlyOf } from "./singapore-date-only-of";
import { compareDateOnly } from "./compare-date-only";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { ValidationError } from "@/lib/errors";
import type { ComputeOccurrenceInput, ComputedOccurrence } from "./types";

// The deadline date engine. For each cycle of the requested range (cycles follow the rule's recurrence,
// starting at periodStart) it evaluates every active milestone and returns the due dates.
// Pure: no database, no clock, no process time zone. Dates are Singapore dates.
export function computeOccurrenceDates(input: ComputeOccurrenceInput): ComputedOccurrence[] {
  const start = singaporeDateOnlyOf(input.periodStart);
  const end = singaporeDateOnlyOf(input.periodEnd);
  if (compareDateOnly(start, end) > 0) throw new ValidationError("Period start must be on or before period end");
  const recurrence = parseOrThrow(recurrenceSchema, input.ruleVersion.recurrence);
  assertApplicabilitySupported(input.ruleVersion.applicability);
  const milestones = normalizeMilestones(input.ruleVersion.milestoneTemplates, input.ruleVersion.businessDayAdjustment);
  return resolveCycles(recurrence, { start, end }).map((cycle) =>
    occurrenceForCycle(cycle, milestones, buildEngineContext(input, cycle, milestones)),
  );
}
