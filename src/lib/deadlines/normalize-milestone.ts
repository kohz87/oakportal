import { milestoneExpressionSchema } from "./date-expression-schema";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import type { BusinessDayAdjustmentMode, DeadlineMilestoneInput, NormalizedMilestone } from "./types";
import { ValidationError } from "@/lib/errors";

const ADJUSTMENTS: readonly BusinessDayAdjustmentMode[] = ["NONE", "PREVIOUS", "NEXT"];

// Parses one stored milestone. The version-level adjustment applies when the milestone has none.
export function normalizeMilestone(input: DeadlineMilestoneInput, versionAdjustment: string | null): NormalizedMilestone {
  if (input.generationMode !== "ONCE_PER_CYCLE") {
    throw new ValidationError("Milestone " + input.key + " needs schedule entries, which the date engine does not receive yet");
  }
  const adjustment = input.businessDayAdjustment ?? versionAdjustment ?? "NONE";
  if (!ADJUSTMENTS.includes(adjustment as BusinessDayAdjustmentMode)) {
    throw new ValidationError("Milestone " + input.key + " has an unknown business-day adjustment");
  }
  return {
    key: input.key,
    label: input.label,
    type: input.type ?? null,
    expression: parseOrThrow(milestoneExpressionSchema, input.dateExpression),
    adjustment: adjustment as BusinessDayAdjustmentMode,
    isActive: input.isActive ?? true,
  };
}
