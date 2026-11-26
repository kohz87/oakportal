import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assembleDeadlineRows } from "./assemble-deadline-rows";
import { buildDeadlineWhere } from "./build-deadline-where";
import { listDeadlinesSchema } from "./schemas";
import { sgToday } from "@/lib/deadlines/sg-today";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";

// Table view: one page of occurrences, earliest due first.
export async function listDeadlines(ctx: Ctx, input: unknown) {
  const args = parseOrThrow(listDeadlinesSchema, input);
  await requirePermission(ctx, "deadlines", "read");
  const scoped = getScopedDb(ctx);
  const where = buildDeadlineWhere(args);
  const [found, total] = await Promise.all([
    scoped.deadlineOccurrence.findMany({
      where,
      orderBy: [{ operativeDueDate: "asc" }, { id: "asc" }],
      skip: (args.page - 1) * args.limit,
      take: args.limit,
    }),
    scoped.deadlineOccurrence.count({ where }),
  ]);
  const rows = await assembleDeadlineRows(ctx, scoped, found, storedDayKey(sgToday()));
  return {
    rows,
    total,
    page: args.page,
    limit: args.limit,
    totalPages: Math.max(1, Math.ceil(total / args.limit)),
  };
}
