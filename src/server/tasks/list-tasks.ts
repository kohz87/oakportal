import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assembleTaskRows } from "./assemble-task-rows";
import { buildTaskWhere } from "./build-task-where";
import { listTasksSchema } from "./schemas";
import { TASK_ROW_SELECT } from "./task-row-select";

// Lists live tasks with filters and quick filters. Each row carries its current stage name and status.
export async function listTasks(ctx: Ctx, input?: unknown) {
  const args = parseOrThrow(listTasksSchema, input ?? {});
  await requirePermission(ctx, "tasks", "read");
  const where = buildTaskWhere(args, new Date(), ctx.userId);
  const scoped = getScopedDb(ctx);
  const [found, total] = await Promise.all([
    scoped.task.findMany({
      where,
      orderBy: [{ dueDate: "asc" }, { createdAt: "desc" }],
      skip: (args.page - 1) * args.limit,
      take: args.limit,
      select: TASK_ROW_SELECT,
    }),
    scoped.task.count({ where }),
  ]);
  return { rows: await assembleTaskRows(ctx, found), total, page: args.page, limit: args.limit };
}
