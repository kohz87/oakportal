import { ValidationError } from "@/lib/errors";
import { normalizeMilestone } from "./normalize-milestone";
import type { DeadlineMilestoneInput, NormalizedMilestone } from "./types";

// Parses every milestone of a version. Keys must be unique because they name the values.
export function normalizeMilestones(inputs: DeadlineMilestoneInput[], versionAdjustment: string | null): NormalizedMilestone[] {
  if (inputs.length === 0) throw new ValidationError("A deadline rule needs at least one milestone");
  const seen = new Set<string>();
  return inputs.map((input) => {
    if (seen.has(input.key)) throw new ValidationError("Milestone key " + input.key + " appears more than once");
    seen.add(input.key);
    return normalizeMilestone(input, versionAdjustment);
  });
}
