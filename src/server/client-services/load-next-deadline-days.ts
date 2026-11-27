import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";

// The earliest open deadline day (YYYY-MM-DD) of each service, by service id. Services with none are left out.
export async function loadNextDeadlineDays(ctx: Ctx, serviceIds: readonly string[]): Promise<Map<string, string>> {
  if (serviceIds.length === 0) return new Map();
  const rows = await getScopedDb(ctx).deadlineOccurrence.groupBy({
    by: ["clientServiceId"],
    where: { clientServiceId: { in: [...serviceIds] }, status: "OPEN" },
    _min: { operativeDueDate: true },
  });
  const days = new Map<string, string>();
  for (const row of rows) {
    if (row.clientServiceId && row._min.operativeDueDate) days.set(row.clientServiceId, storedDayKey(row._min.operativeDueDate));
  }
  return days;
}
