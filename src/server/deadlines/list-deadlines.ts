import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { paginateRows } from "@/lib/sort/paginate-rows";
import { sortRows } from "@/lib/sort/sort-rows";
import { assembleDeadlineRows } from "./assemble-deadline-rows";
import { buildDeadlineWhere } from "./build-deadline-where";
import { deadlineDbOrder } from "./deadline-db-order";
import { deadlineSortValue } from "./deadline-sort-value";
import { listDeadlinesSchema } from "./schemas";
import { sgToday } from "@/lib/deadlines/sg-today";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";

// A sort on a company or status (not real columns) needs the whole list in order, so up to this many matches (open first, then earliest due)
// are loaded and sorted in memory. Due date, period and filing sort in the database and page there.
export const DEADLINE_SORT_LOAD_CAP = 5000;

// Table view: one page of occurrences, open ones first and then earliest due, unless args.sort names a column. matched is the real number of matches;
// total is what the pager pages over (the same, unless an in-memory sort cut the list at the cap, then capped is true).
export async function listDeadlines(ctx: Ctx, input: unknown) {
  const args = parseOrThrow(listDeadlinesSchema, input);
  await requirePermission(ctx, "deadlines", "read");
  const scoped = getScopedDb(ctx);
  const where = buildDeadlineWhere(args);
  const dbOrder = args.sort ? deadlineDbOrder(args.sort) : undefined;
  const inMemory = Boolean(args.sort) && !dbOrder;
  const [found, matched] = await Promise.all([
    scoped.deadlineOccurrence.findMany({
      where,
      // Status sorts in the enum's declared order, so OPEN comes before filed, waived and cancelled.
      orderBy: dbOrder ?? [{ status: "asc" }, { operativeDueDate: "asc" }, { id: "asc" }],
      ...(inMemory ? { take: DEADLINE_SORT_LOAD_CAP } : { skip: (args.page - 1) * args.limit, take: args.limit }),
    }),
    scoped.deadlineOccurrence.count({ where }),
  ]);
  const assembled = await assembleDeadlineRows(ctx, scoped, found, storedDayKey(sgToday()));
  const rows = inMemory && args.sort ? paginateRows(sortRows(assembled, args.sort, deadlineSortValue), args.page, args.limit) : assembled;
  const capped = inMemory && matched > DEADLINE_SORT_LOAD_CAP;
  const total = capped ? DEADLINE_SORT_LOAD_CAP : matched;
  return {
    rows,
    total,
    matched,
    capped,
    page: args.page,
    limit: args.limit,
    totalPages: Math.max(1, Math.ceil(total / args.limit)),
  };
}
