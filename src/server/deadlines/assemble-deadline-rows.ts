import type { DeadlineOccurrence } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import type { getScopedDb } from "@/lib/db/scoped";
import { loadUserNames } from "@/lib/workspace/load-user-names";
import { toPlain } from "@/server/companies/to-plain";
import { deadlineTiming } from "./deadline-timing";
import { uniqueValues as unique } from "./unique-values";
import { storedDayKey } from "./stored-day-key";

type ScopedDb = ReturnType<typeof getScopedDb>;

// Adds company, service, cycle and owner names to occurrence rows. Each lookup is its own scoped query.
export async function assembleDeadlineRows(
  ctx: Ctx,
  scoped: ScopedDb,
  occurrences: DeadlineOccurrence[],
  todayKey: string,
) {
  const [companies, services, cycles] = await Promise.all([
    scoped.company.findMany({
      where: { id: { in: unique(occurrences.map((o) => o.companyId)) } },
      select: { id: true, name: true, ownerUserId: true },
    }),
    scoped.clientService.findMany({
      where: { id: { in: unique(occurrences.map((o) => o.clientServiceId)) } },
      select: { id: true, serviceName: true, familyName: true },
    }),
    scoped.serviceCycle.findMany({
      where: { id: { in: unique(occurrences.map((o) => o.cycleId)) } },
      select: { id: true, periodKey: true },
    }),
  ]);
  const companyById = new Map(companies.map((c) => [c.id, c]));
  const serviceById = new Map(services.map((s) => [s.id, s]));
  const cycleById = new Map(cycles.map((c) => [c.id, c]));
  const ownerIds = occurrences.map((o) => o.monitoringOwnerId ?? companyById.get(o.companyId)?.ownerUserId ?? null);
  const owners = await loadUserNames(ctx, unique(ownerIds));

  return toPlain(
    occurrences.map((occ, i) => {
      const company = companyById.get(occ.companyId);
      const service = occ.clientServiceId ? serviceById.get(occ.clientServiceId) : undefined;
      const cycle = cycleById.get(occ.cycleId);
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
        periodKey: cycle?.periodKey ?? null,
      };
    }),
  );
}
