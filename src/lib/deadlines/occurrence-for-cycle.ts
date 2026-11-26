import { evaluateMilestone } from "./evaluate-milestone";
import { singaporeMidnight } from "./singapore-midnight";
import type { ComputedOccurrence, CycleWindow, EngineContext, NormalizedMilestone } from "./types";
import { ValidationError } from "@/lib/errors";

// One occurrence per cycle. dueDate is the earliest active milestone. statutoryDueDate is the earliest
// STATUTORY milestone, or dueDate when the rule has none.
export function occurrenceForCycle(cycle: CycleWindow, milestones: NormalizedMilestone[], ctx: EngineContext): ComputedOccurrence {
  const active = milestones.filter((milestone) => milestone.isActive);
  if (active.length === 0) throw new ValidationError("A deadline rule needs at least one active milestone");
  const values = active.map((milestone) => ({
    key: milestone.key,
    label: milestone.label,
    date: singaporeMidnight(evaluateMilestone(milestone.key, ctx)),
    type: milestone.type,
  }));
  const dueDate = earliest(values.map((value) => value.date));
  const statutory = values.filter((value) => value.type === "STATUTORY").map((value) => value.date);
  return {
    key: cycle.start + "/" + cycle.end,
    label: "Period " + cycle.start + " to " + cycle.end,
    dueDate,
    statutoryDueDate: statutory.length > 0 ? earliest(statutory) : dueDate,
    milestones: values.map(({ key, label, date }) => ({ key, label, date })),
  };
}

function earliest(dates: Date[]): Date {
  return dates.reduce((min, date) => (date.getTime() < min.getTime() ? date : min));
}
