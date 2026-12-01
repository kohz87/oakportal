import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { isWorkedOnDeadline } from "@/lib/deadlines/is-worked-on-deadline";
import { RECONCILE_CANCEL_REASON } from "./apply-cycle-plan-diff";
import type { CyclePlan } from "./build-cycle-plan";

// The one plan-effect count: the service panel's setup preview and the regeneration script (scripts/deadlines/lib) both use it.
// What applying this plan to the service would change, from what the service holds now, counted the way the diff counts.
// created: planned deadlines with no row yet, and rows an earlier run cancelled that are planned again. redated: open rows whose
// calculated date moves or whose operative date follows. cancelled: open rows (of rules that calculated) no longer planned.
// kept: those among them staff worked on, which stay open. Reads only.
export async function countServicePlanEffect(ctx: Ctx, clientServiceId: string, planned: CyclePlan): Promise<{ created: number; redated: number; cancelled: number; kept: number }> {
  const scoped = getScopedDb(ctx);
  const cycles = await scoped.serviceCycle.findMany({
    where: { clientServiceId, origin: "RULE", generationKey: "BASE" },
    select: { id: true, ruleId: true, periodKey: true },
  });
  const keyByCycle = new Map(cycles.map((c) => [c.id, c.ruleId + "|" + c.periodKey]));
  const rows = await scoped.deadlineOccurrence.findMany({
    where: { clientServiceId, cycleId: { in: cycles.map((c) => c.id) } },
    select: {
      id: true, cycleId: true, milestoneKey: true, scheduleEntryKey: true, status: true, cancellationReason: true,
      calculatedDueDate: true, operativeDueDate: true, dateOverridden: true, notes: true,
    },
  });
  const existing = new Map(rows.map((r) => [(keyByCycle.get(r.cycleId) ?? "") + "|" + r.milestoneKey + "|" + r.scheduleEntryKey, r]));
  const failed = new Set(planned.failures.map((f) => f.ruleId));
  const plannedKeys = new Set<string>();
  let created = 0;
  let redated = 0;
  for (const o of planned.occurrences) {
    const key = o.cycleKey + "|" + o.milestoneKey + "|" + o.scheduleEntryKey;
    if (plannedKeys.has(key)) continue;
    plannedKeys.add(key);
    const row = existing.get(key);
    if (!row) {
      created++;
      continue;
    }
    const reinstate = row.status === "CANCELLED" && row.cancellationReason === RECONCILE_CANCEL_REASON;
    if (reinstate) created++;
    else if (row.status === "OPEN" && (row.calculatedDueDate.getTime() !== o.dueDate.getTime() || (!row.dateOverridden && row.operativeDueDate.getTime() !== o.dueDate.getTime()))) redated++;
  }
  const gone = [...existing.entries()].filter(([key, row]) => row.status === "OPEN" && !plannedKeys.has(key) && !failed.has(key.split("|")[0] ?? ""));
  const tasks = gone.length === 0 ? [] : await scoped.task.findMany({ where: { deadlineOccurrenceId: { in: gone.map(([, row]) => row.id) }, deletedAt: null }, select: { deadlineOccurrenceId: true } });
  const linked = new Set(tasks.map((t) => t.deadlineOccurrenceId));
  const kept = gone.filter(([, row]) => isWorkedOnDeadline(row, linked.has(row.id))).length;
  return { created, redated, cancelled: gone.length - kept, kept };
}
