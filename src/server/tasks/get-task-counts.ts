import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { buildTaskWhere, type QuickFilter } from "./build-task-where";
import { taskCountsSchema } from "./schemas";
import { OPEN_TASK_STATUSES } from "./open-task-statuses";

const QUICK: QuickFilter[] = ["mine", "dueThisWeek", "waitingOnClient", "overdue"];

// Counts of open tasks for the dock badge (or one company's, with companyId). Each count is the open tasks that match one quick filter.
export async function getTaskCounts(ctx: Ctx, input?: unknown) {
  const { companyId } = parseOrThrow(taskCountsSchema, input ?? {});
  await requirePermission(ctx, "tasks", "read");
  const now = new Date();
  const scoped = getScopedDb(ctx);
  const openOnly = { status: { in: OPEN_TASK_STATUSES } };
  const [open, ...quick] = await Promise.all([
    scoped.task.count({ where: { AND: [buildTaskWhere({ companyId }, now, ctx.userId), openOnly] } }),
    ...QUICK.map((quickFilter) => scoped.task.count({
      where: { AND: [buildTaskWhere({ quick: quickFilter, companyId }, now, ctx.userId), openOnly] },
    })),
  ]);
  return {
    open,
    mine: quick[0] ?? 0,
    dueThisWeek: quick[1] ?? 0,
    waitingOnClient: quick[2] ?? 0,
    overdue: quick[3] ?? 0,
  };
}
