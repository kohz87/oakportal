import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { chunkIds } from "@/lib/ids/chunk-ids";
import { loadCompanyLevelNextDeadlines } from "./load-company-level-next-deadlines";

/** linked is false for a company-level deadline shown because no deadline is linked to the service yet. */
export type NextDeadline = { day: string; ruleCode: string | null; ruleName: string | null; linked: boolean };

// The earliest open deadline of each service, by service id: its day (YYYY-MM-DD) and the rule it comes from. A deadline
// counts for the service that owns it (clientServiceId) and for the service named as delivering it (deliveryClientServiceId, which
// is what linking a company's deadlines to a service sets). A service with none of its own falls back to the company's earliest open
// deadline that no service holds, for a rule the service runs, marked linked: false. Services with none are left out. The rule is
// found through the cycle with its own scoped queries.
export async function loadNextDeadlineDays(ctx: Ctx, serviceIds: readonly string[]): Promise<Map<string, NextDeadline>> {
  if (serviceIds.length === 0) return new Map();
  const scoped = getScopedDb(ctx);
  const wanted = new Set(serviceIds);
  const rows = await scoped.deadlineOccurrence.findMany({
    where: { OR: [{ clientServiceId: { in: [...serviceIds] } }, { deliveryClientServiceId: { in: [...serviceIds] } }], status: "OPEN" },
    orderBy: [{ operativeDueDate: "asc" }, { id: "asc" }],
    select: { clientServiceId: true, deliveryClientServiceId: true, operativeDueDate: true, cycleId: true },
  });
  const first = new Map<string, { day: string; cycleId: string; ruleId?: string; linked: boolean }>();
  for (const row of rows) {
    for (const id of [row.clientServiceId, row.deliveryClientServiceId]) {
      if (id && wanted.has(id) && !first.has(id)) first.set(id, { day: storedDayKey(row.operativeDueDate), cycleId: row.cycleId, linked: true });
    }
  }
  const missing = serviceIds.filter((id) => !first.has(id));
  if (missing.length > 0) {
    const services = (
      await Promise.all(chunkIds(missing).map((ids) => scoped.clientService.findMany({ where: { id: { in: ids }, deletedAt: null, status: { in: ["ACTIVE", "PAUSED"] } }, select: { id: true, companyId: true } })))
    ).flat();
    for (const [id, entry] of await loadCompanyLevelNextDeadlines(scoped, services)) first.set(id, { ...entry, linked: false });
  }
  // The fallback already knows its rule; only the cycles of the linked deadlines are read.
  const unknownCycleIds = [...new Set([...first.values()].filter((entry) => entry.ruleId === undefined).map((entry) => entry.cycleId))];
  const cycles = (await Promise.all(chunkIds(unknownCycleIds).map((ids) => scoped.serviceCycle.findMany({ where: { id: { in: ids } }, select: { id: true, ruleId: true } })))).flat();
  const ruleOfCycle = new Map(cycles.map((cycle) => [cycle.id, cycle.ruleId]));
  const ruleIds = [...new Set([...ruleOfCycle.values(), ...[...first.values()].flatMap((entry) => (entry.ruleId ? [entry.ruleId] : []))])];
  const rules = await scoped.deadlineRule.findMany({ where: { id: { in: ruleIds } }, select: { id: true, code: true, name: true } });
  const ruleById = new Map(rules.map((rule) => [rule.id, rule]));
  const next = new Map<string, NextDeadline>();
  for (const [serviceId, entry] of first) {
    const rule = ruleById.get(entry.ruleId ?? ruleOfCycle.get(entry.cycleId) ?? "");
    next.set(serviceId, { day: entry.day, ruleCode: rule?.code ?? null, ruleName: rule?.name ?? null, linked: entry.linked });
  }
  return next;
}
