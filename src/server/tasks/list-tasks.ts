import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { paginateRows } from "@/lib/sort/paginate-rows";
import { sortRows } from "@/lib/sort/sort-rows";
import { assembleTaskRows } from "./assemble-task-rows";
import { buildTaskWhere } from "./build-task-where";
import { capTaskMatches } from "./cap-task-matches";
import { isDbSortedTaskKey } from "./is-db-sorted-task-key";
import { listTasksSchema } from "./schemas";
import { TASK_ROW_SELECT } from "./task-row-select";
import { taskOrderBy } from "./task-order-by";
import { taskSortValue } from "./task-sort-value";
import { TASK_SORT_CAP } from "./task-sort-cap";

// Lists live tasks with filters and quick filters. Each row carries its current stage name and status.
// By default (or sorted by title or due date) the database orders and cuts the page. A sort on company, status, stage or owner needs the whole
// match in order, so the matches are loaded (at most TASK_SORT_CAP), sorted in memory and then cut into the page. When the cap cut the list, capped is true and total is the
// capped number, so the pager stays correct.
export async function listTasks(ctx: Ctx, input?: unknown) {
  const args = parseOrThrow(listTasksSchema, input ?? {});
  await requirePermission(ctx, "tasks", "read");
  const where = buildTaskWhere(args, new Date(), ctx.userId);
  const scoped = getScopedDb(ctx);
  if (isDbSortedTaskKey(args.sort)) {
    const [found, total] = await Promise.all([
      scoped.task.findMany({
        where,
        orderBy: taskOrderBy(args.sort),
        skip: (args.page - 1) * args.limit,
        take: args.limit,
        select: TASK_ROW_SELECT,
      }),
      scoped.task.count({ where }),
    ]);
    return { rows: await assembleTaskRows(ctx, found), total, capped: false, page: args.page, limit: args.limit };
  }
  const loadedRows = await scoped.task.findMany({ where, orderBy: taskOrderBy(undefined), take: TASK_SORT_CAP + 1, select: TASK_ROW_SELECT });
  const { rows: matches, capped } = capTaskMatches(loadedRows, TASK_SORT_CAP);
  const sorted = sortRows(await assembleTaskRows(ctx, matches), args.sort, taskSortValue);
  return { rows: paginateRows(sorted, args.page, args.limit), total: sorted.length, capped, page: args.page, limit: args.limit };
}
