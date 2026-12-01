import type { DeadlineOccurrence } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import type { getScopedDb } from "@/lib/db/scoped";
import { loadUserNames } from "@/lib/workspace/load-user-names";
import { toPlain } from "@/server/companies/to-plain";
import { deadlineTiming } from "./deadline-timing";
import { uniqueValues as unique } from "./unique-values";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { loadLinkedTasks } from "./load-linked-tasks";

type ScopedDb = ReturnType<typeof getScopedDb>;

// Adds company, service, cycle and owner names to occurrence rows. Each lookup is its own scoped query.
export async function assembleDeadlineRows(
  ctx: Ctx,
  scoped: ScopedDb,
  occurrences: DeadlineOccurrence[],
  todayKey: string,
) {
  const [companies, services, cycles, linkedTasks] = await Promise.all([
    scoped.company.findMany({
      where: { id: { in: unique(occurrences.map((o) => o.companyId)) } },
      select: { id: true, name: true, ownerUserId: true },
    }),
    scoped.clientService.findMany({
      where: { id: { in: unique(occurrences.flatMap((o) => [o.clientServiceId, o.deliveryClientServiceId])) } },
      select: { id: true, serviceName: true, familyName: true, status: true },
    }),
    scoped.serviceCycle.findMany({
      where: { id: { in: unique(occurrences.map((o) => o.cycleId)) } },
      select: { id: true, periodKey: true, ruleId: true },
    }),
    loadLinkedTasks(scoped, occurrences.map((o) => o.id)),
  ]);
  const rules = await scoped.deadlineRule.findMany({
    where: { id: { in: unique(cycles.map((c) => c.ruleId)) } },
    select: { id: true, code: true, name: true },
  });
  const ruleById = new Map(rules.map((r) => [r.id, r]));
  const companyById = new Map(companies.map((c) => [c.id, c]));
  const serviceById = new Map(services.map((s) => [s.id, s]));
  const cycleById = new Map(cycles.map((c) => [c.id, c]));
  const ownerIds = occurrences.map((o) => o.monitoringOwnerId ?? companyById.get(o.companyId)?.ownerUserId ?? null);
  const owners = await loadUserNames(ctx, unique(ownerIds));

  return toPlain(
    occurrences.map((occ, i) => {
      const company = companyById.get(occ.companyId);
      const serviceId = occ.clientServiceId ?? occ.deliveryClientServiceId;
      const service = serviceId ? serviceById.get(serviceId) : undefined;
      const cycle = cycleById.get(occ.cycleId);
      const rule = cycle ? ruleById.get(cycle.ruleId) : undefined;
      const dueDay = storedDayKey(occ.operativeDueDate);
      const ownerId = ownerIds[i] ?? null;
      return {
        ...occ,
        dueDay,
        timing: deadlineTiming(occ.status, dueDay, todayKey),
        companyName: company?.name ?? null,
        ownerId,
        ownerName: ownerId ? (owners.get(ownerId) ?? null) : null,
        serviceName: service?.serviceName ?? null,
        familyName: service?.familyName ?? null,
        // A paused service keeps its deadlines; this flags them.
        servicePaused: service?.status === "PAUSED",
        periodKey: cycle?.periodKey ?? null,
        ruleCode: rule?.code ?? null,
        ruleName: rule?.name ?? null,
        linkedTask: linkedTasks.get(occ.id) ?? null,
      };
    }),
  );
}
