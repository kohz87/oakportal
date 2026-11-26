import { applyBusinessDayAdjustment } from "./apply-business-day-adjustment";
import { evaluateDateExpression } from "./evaluate-date-expression";
import type { DateOnly, EngineContext } from "./types";
import { ValidationError } from "@/lib/errors";

// Resolves one milestone for the current cycle, once. Milestones that reference each other resolve
// on demand; a loop is rejected rather than recursing forever.
export function evaluateMilestone(key: string, ctx: EngineContext): DateOnly {
  const cached = ctx.resolved.get(key);
  if (cached !== undefined) return cached;
  const milestone = ctx.milestones.get(key);
  if (!milestone) throw new ValidationError("Milestone " + key + " is not defined on this rule");
  if (ctx.inProgress.has(key)) throw new ValidationError("Milestone " + key + " depends on itself");
  ctx.inProgress.add(key);
  let value: DateOnly;
  try {
    value = applyBusinessDayAdjustment(evaluateDateExpression(milestone.expression, ctx), milestone.adjustment, ctx);
  } finally {
    ctx.inProgress.delete(key);
  }
  ctx.resolved.set(key, value);
  return value;
}
