import type { Ctx } from "@/lib/ctx/types";
import { sgToday } from "@/lib/deadlines/sg-today";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { deadlineWorkloadSchema } from "./schemas";
import { loadOpenDeadlineRows } from "./load-open-deadline-rows";
import { groupDeadlineWorkload } from "./group-deadline-workload";

// Workload view: every open deadline per owner per week (weeks start Monday, Singapore days), overdue ones included.
// Deadlines with no monitoring or company owner go to the "Unassigned" lane. Any from/to the caller sends is ignored.
export async function getDeadlineWorkload(ctx: Ctx, input: unknown) {
  const args = parseOrThrow(deadlineWorkloadSchema, input);
  await requirePermission(ctx, "deadlines", "read");
  const { rows, truncated } = await loadOpenDeadlineRows(ctx, args);
  return { owners: groupDeadlineWorkload(rows, storedDayKey(sgToday())), truncated };
}
