import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { CyclePlan } from "@/server/client-services/build-cycle-plan";

// Counts the open deadlines of one service whose due date would change under the planned dates. Reads only.
// A planned deadline is matched by "cycleKey|milestoneKey|scheduleEntryKey"; the first occurrence of a key wins, as applyCyclePlanDiff does.
export async function countMovedDeadlines(ctx: Ctx, clientServiceId: string, planned: CyclePlan): Promise<number> {
  const scoped = getScopedDb(ctx);
  const cycles = await scoped.serviceCycle.findMany({
    where: { clientServiceId, origin: "RULE", generationKey: "BASE" },
    select: { id: true, ruleId: true, periodKey: true },
  });
  const cycleKeyById = new Map(cycles.map((c) => [c.id, c.ruleId + "|" + c.periodKey]));
  if (cycleKeyById.size === 0) return 0;
  const rows = await scoped.deadlineOccurrence.findMany({
    where: { clientServiceId, cycleId: { in: [...cycleKeyById.keys()] }, status: "OPEN", dateOverridden: false },
    select: { cycleId: true, milestoneKey: true, scheduleEntryKey: true, operativeDueDate: true },
  });
  const plannedDate = new Map<string, number>();
  for (const occurrence of planned.occurrences) {
    const key = occurrence.cycleKey + "|" + occurrence.milestoneKey + "|" + occurrence.scheduleEntryKey;
    if (!plannedDate.has(key)) plannedDate.set(key, occurrence.dueDate.getTime());
  }
  let moved = 0;
  for (const row of rows) {
    const cycleKey = cycleKeyById.get(row.cycleId);
    if (cycleKey === undefined) continue;
    const next = plannedDate.get(cycleKey + "|" + row.milestoneKey + "|" + row.scheduleEntryKey);
    if (next !== undefined && next !== row.operativeDueDate.getTime()) moved += 1;
  }
  return moved;
}
