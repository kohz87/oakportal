import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { deadlineRangeSchema } from "./schemas";
import { loadDeadlineRowsInRange } from "./load-deadline-rows-in-range";
import { groupDeadlineWorkload } from "./group-deadline-workload";

// Workload view: open deadlines per owner per week (weeks start Monday, Singapore days).
export async function getDeadlineWorkload(ctx: Ctx, input: unknown) {
  const args = parseOrThrow(deadlineRangeSchema, input);
  await requirePermission(ctx, "deadlines", "read");
  const { rows, truncated } = await loadDeadlineRowsInRange(ctx, args);
  return { owners: groupDeadlineWorkload(rows), truncated };
}
