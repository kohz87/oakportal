import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { sgToday } from "@/lib/deadlines/sg-today";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { assembleDeadlineRows } from "./assemble-deadline-rows";
import { buildDeadlineWhere } from "./build-deadline-where";
import { OPEN_ROW_CAP } from "./load-open-deadline-rows";

type Filters = {
  companyId?: string;
  ownerId?: string;
  serviceId?: string;
  ruleCodes?: string[];
  overdue?: boolean;
  unconfirmed?: boolean;
  pending?: boolean;
  needsCheck?: boolean;
  status?: ("OPEN" | "COMPLETED" | "WAIVED" | "CANCELLED")[];
};

// Rows for the matrix: every open deadline, plus the most recent completed one for each client and filing type.
// Sorted by due date ascending, so the next open deadline of a cell comes first. Completed history is read newest first
// and capped, so a long filing history can never push upcoming deadlines out.
export async function loadDeadlineMatrixRows(ctx: Ctx, filters: Filters) {
  const scoped = getScopedDb(ctx);
  const todayKey = storedDayKey(sgToday());
  const { overdue, unconfirmed, pending, needsCheck, status, ...scope } = filters;
  // A stat tile narrows the matrix to one side: overdue, unconfirmed and Open are open work, Completed is filed work.
  const only = overdue || unconfirmed || pending || needsCheck || (status?.length === 1 && status[0] === "OPEN") ? "open" : status?.length === 1 && status[0] === "COMPLETED" ? "done" : null;
  const [open, completed] = await Promise.all([
    only === "done"
      ? Promise.resolve([])
      : scoped.deadlineOccurrence.findMany({
          where: buildDeadlineWhere({ ...scope, overdue, unconfirmed, pending, needsCheck, status: ["OPEN"] }),
          orderBy: [{ operativeDueDate: "asc" }, { id: "asc" }],
          take: OPEN_ROW_CAP + 1,
        }),
    only === "open"
      ? Promise.resolve([])
      : scoped.deadlineOccurrence.findMany({
          where: buildDeadlineWhere({ ...scope, status: ["COMPLETED"] }),
          orderBy: [{ operativeDueDate: "desc" }, { id: "asc" }],
          take: OPEN_ROW_CAP,
        }),
  ]);
  const [openRows, completedRows] = await Promise.all([
    assembleDeadlineRows(ctx, scoped, open.slice(0, OPEN_ROW_CAP), todayKey),
    assembleDeadlineRows(ctx, scoped, completed, todayKey),
  ]);
  const latest = new Map<string, (typeof completedRows)[number]>();
  for (const row of completedRows) {
    const key = row.companyId + "|" + (row.ruleCode ?? "");
    if (!latest.has(key)) latest.set(key, row);
  }
  const rows = [...openRows, ...latest.values()].sort((a, b) => a.dueDay.localeCompare(b.dueDay) || a.id.localeCompare(b.id));
  return { rows, truncated: open.length > OPEN_ROW_CAP };
}
