import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";

export type NextDeadline = { day: string; ruleCode: string | null; ruleName: string | null };

// The earliest open deadline of each service, by service id: its day (YYYY-MM-DD) and the rule it comes from. A deadline
// counts for the service that owns it and for the service named as delivering it. Services with none are left out. The rule is found through the cycle with its own scoped queries.
export async function loadNextDeadlineDays(ctx: Ctx, serviceIds: readonly string[]): Promise<Map<string, NextDeadline>> {
  if (serviceIds.length === 0) return new Map();
  const scoped = getScopedDb(ctx);
  const wanted = new Set(serviceIds);
  const rows = await scoped.deadlineOccurrence.findMany({
    where: { OR: [{ clientServiceId: { in: [...serviceIds] } }, { deliveryClientServiceId: { in: [...serviceIds] } }], status: "OPEN" },
    orderBy: [{ operativeDueDate: "asc" }, { id: "asc" }],
    select: { clientServiceId: true, deliveryClientServiceId: true, operativeDueDate: true, cycleId: true },
  });
  const first = new Map<string, { day: string; cycleId: string }>();
  for (const row of rows) {
    for (const id of [row.clientServiceId, row.deliveryClientServiceId]) {
      if (id && wanted.has(id) && !first.has(id)) first.set(id, { day: storedDayKey(row.operativeDueDate), cycleId: row.cycleId });
    }
  }
  const cycles = await scoped.serviceCycle.findMany({
    where: { id: { in: [...new Set([...first.values()].map((entry) => entry.cycleId))] } },
    select: { id: true, ruleId: true },
  });
  const rules = await scoped.deadlineRule.findMany({
    where: { id: { in: [...new Set(cycles.map((cycle) => cycle.ruleId))] } },
    select: { id: true, code: true, name: true },
  });
  const ruleByCycle = new Map(cycles.map((cycle) => [cycle.id, rules.find((rule) => rule.id === cycle.ruleId)]));
  const next = new Map<string, NextDeadline>();
  for (const [serviceId, entry] of first) {
    const rule = ruleByCycle.get(entry.cycleId);
    next.set(serviceId, { day: entry.day, ruleCode: rule?.code ?? null, ruleName: rule?.name ?? null });
  }
  return next;
}
