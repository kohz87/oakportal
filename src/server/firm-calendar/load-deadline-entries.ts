import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { codeLabel } from "@/lib/labels/code-label";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { assembleDeadlineRows } from "@/server/deadlines/assemble-deadline-rows";
import { buildDeadlineWhere } from "@/server/deadlines/build-deadline-where";
import type { CalendarEntry } from "./calendar-types";

// Every open deadline due from `from` to `to` (stored days, both included), with no row cap: a cap would drop rows, and a dropped row would
// look like a finished deadline and lose its event. Done, waived and cancelled deadlines are not open, and deadlines of removed companies are
// left out, as in the deadline screens. The person responsible is the monitoring owner, or else the company owner.
export async function loadDeadlineEntries(ctx: Ctx, from: Date, to: Date): Promise<CalendarEntry[]> {
  const scoped = getScopedDb(ctx);
  const found = await scoped.deadlineOccurrence.findMany({
    where: buildDeadlineWhere({ status: ["OPEN"], from, to }),
    orderBy: [{ operativeDueDate: "asc" }, { id: "asc" }],
  });
  const rows = await assembleDeadlineRows(ctx, scoped, found, storedDayKey(from));
  return rows.map((row) => ({
    kind: "DEADLINE",
    sourceId: row.id,
    title: row.ruleName ?? row.milestoneKey,
    companyName: row.companyName,
    dayKey: storedDayKey(row.operativeDueDate),
    responsible: row.ownerName,
    statusText: codeLabel(row.status),
    link: "/deadlines?deadline=" + row.id,
  }));
}
