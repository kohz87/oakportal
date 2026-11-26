import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { buildDeadlineWhere, type DeadlineFilters } from "./build-deadline-where";
import { assembleDeadlineRows } from "./assemble-deadline-rows";
import { sgToday } from "@/lib/deadlines/sg-today";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";

const ROW_CAP = 5000;

// Rows for the matrix, calendar and workload views. Reports truncated when the range holds more than ROW_CAP rows.
export async function loadDeadlineRowsInRange(ctx: Ctx, filters: DeadlineFilters) {
  const scoped = getScopedDb(ctx);
  const found = await scoped.deadlineOccurrence.findMany({
    where: buildDeadlineWhere(filters),
    orderBy: [{ operativeDueDate: "asc" }, { id: "asc" }],
    take: ROW_CAP + 1,
  });
  const truncated = found.length > ROW_CAP;
  const rows = await assembleDeadlineRows(ctx, scoped, found.slice(0, ROW_CAP), storedDayKey(sgToday()));
  return { rows, truncated };
}
