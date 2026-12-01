import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { sgToday } from "@/lib/deadlines/sg-today";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { assembleDeadlineRows } from "./assemble-deadline-rows";
import { buildDeadlineWhere } from "./build-deadline-where";

export const OPEN_ROW_CAP = 5000;

// Every open deadline (no date bounds), earliest due first, for the workload view. Reports truncated past the cap.
export async function loadOpenDeadlineRows(ctx: Ctx, filters: { companyId?: string; ownerId?: string; serviceId?: string; ruleCodes?: string[]; overdue?: boolean; unconfirmed?: boolean; pending?: boolean; needsCheck?: boolean }) {
  const scoped = getScopedDb(ctx);
  const found = await scoped.deadlineOccurrence.findMany({
    where: buildDeadlineWhere({ ...filters, status: ["OPEN"] }),
    orderBy: [{ operativeDueDate: "asc" }, { id: "asc" }],
    take: OPEN_ROW_CAP + 1,
  });
  const rows = await assembleDeadlineRows(ctx, scoped, found.slice(0, OPEN_ROW_CAP), storedDayKey(sgToday()));
  return { rows, truncated: found.length > OPEN_ROW_CAP };
}
