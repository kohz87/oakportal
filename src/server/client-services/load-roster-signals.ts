import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { deadlineNextAction } from "@/lib/deadlines/deadline-next-action";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { hasPermission } from "@/lib/permissions/has-permission";
import { computeServiceWarnings } from "./compute-service-warnings";
import { billingScheduleOf, type BillingSchedule } from "./billing-schedule";
import { pickNextBilling, type NextBilling } from "./pick-next-billing";

export interface RosterService {
  id: string;
  companyId: string;
  serviceName: string;
  status: string;
  billingDisposition: string;
}

export interface RosterSignals {
  /** False when the person cannot read billing: the Billing column is then left out. */
  showBilling: boolean;
  byCompany: Map<string, { warnings: string[]; billing: NextBilling | null }>;
  /** Each service's billing schedule, for the Billing column of the Services table. */
  scheduleByService: Map<string, BillingSchedule>;
  /** Each active service's own warnings (no billing rule, no owner, overdue deadlines), for the Services table. */
  warningsByService: Map<string, string[]>;
}

// What the roster's Warnings and Billing columns show for each company, and the Services table's Warnings for each service. Warnings come from the company's active
// services (no billing rule, no owner, an overdue deadline); Billing is the next open billing occurrence.
export async function loadRosterSignals(
  ctx: Ctx,
  services: readonly RosterService[],
  ownerlessCompanyIds: ReadonlySet<string>,
): Promise<RosterSignals> {
  const scoped = getScopedDb(ctx);
  const today = singaporeDayKey(new Date());
  const showBilling = await hasPermission(ctx, "billing", "read");
  const active = services.filter((service) => service.status === "ACTIVE");
  const ids = active.map((service) => service.id);
  const companyIds = [...new Set(services.map((service) => service.companyId))];
  const [feeLines, overdue, occurrences] = await Promise.all([
    scoped.clientServiceFeeLine.findMany({
      where: { clientServiceId: { in: services.map((service) => service.id) }, isActive: true, deletedAt: null },
      select: { clientServiceId: true },
    }),
    // A deadline counts for the service that owns it and for the one named as delivering it, as everywhere else.
    scoped.deadlineOccurrence.findMany({
      where: {
        OR: [{ clientServiceId: { in: ids } }, { deliveryClientServiceId: { in: ids } }],
        status: "OPEN",
        operativeDueDate: { lt: dayKeyToDbDate(today) },
      },
      select: { clientServiceId: true, deliveryClientServiceId: true, periodProvisional: true, filingStatusUnconfirmed: true, filingResponsibility: true },
    }),
    showBilling
      ? scoped.billingOccurrence.findMany({
          where: { companyId: { in: companyIds }, status: "OPEN" },
          select: { companyId: true, status: true, operativeExpectedDate: true },
        })
      : Promise.resolve([]),
  ]);
  const withFeeLine = new Set(feeLines.map((line) => line.clientServiceId));
  const overdueBy = new Map<string, number>();
  // Per service, how many of those need a step other than filing, by how that step reads in a count.
  const stepsBy = new Map<string, Map<string, number>>();
  for (const row of overdue) {
    const next = deadlineNextAction(row);
    for (const id of new Set([row.clientServiceId, row.deliveryClientServiceId])) {
      if (!id) continue;
      overdueBy.set(id, (overdueBy.get(id) ?? 0) + 1);
      if (next.kind === "file") continue;
      const steps = stepsBy.get(id) ?? new Map<string, number>();
      stepsBy.set(id, steps.set(next.tally, (steps.get(next.tally) ?? 0) + 1));
    }
  }
  const byCompany: RosterSignals["byCompany"] = new Map();
  for (const companyId of companyIds) byCompany.set(companyId, { warnings: [], billing: null });
  const warningsByService: RosterSignals["warningsByService"] = new Map();
  for (const service of active) {
    const overdueSteps = [...(stepsBy.get(service.id) ?? [])].sort(([a], [b]) => a.localeCompare(b)).map(([tally, count]) => ({ tally, count }));
    warningsByService.set(
      service.id,
      computeServiceWarnings({
        serviceName: service.serviceName,
        hasBillingRule: withFeeLine.has(service.id) || service.billingDisposition === "NOT_REQUIRED",
        noOwner: ownerlessCompanyIds.has(service.companyId),
        overdueDeadlines: overdueBy.get(service.id) ?? 0,
        overdueSteps,
        bare: true,
      }),
    );
    const entry = byCompany.get(service.companyId);
    if (!entry) continue;
    entry.warnings.push(
      ...computeServiceWarnings({
        serviceName: service.serviceName,
        hasBillingRule: withFeeLine.has(service.id) || service.billingDisposition === "NOT_REQUIRED",
        // The company's missing owner is reported once, below, not for every service.
        noOwner: false,
        overdueDeadlines: overdueBy.get(service.id) ?? 0,
        overdueSteps,
      }),
    );
  }
  // Grouped once by company, so each company does not scan every row.
  const occurrencesByCompany = new Map<string, { status: string; dayKey: string }[]>();
  for (const row of occurrences) {
    const list = occurrencesByCompany.get(row.companyId) ?? [];
    list.push({ status: row.status, dayKey: storedDayKey(row.operativeExpectedDate) });
    occurrencesByCompany.set(row.companyId, list);
  }
  const activeCompanyIds = new Set(active.map((service) => service.companyId));
  for (const companyId of companyIds) {
    const entry = byCompany.get(companyId)!;
    if (ownerlessCompanyIds.has(companyId) && activeCompanyIds.has(companyId)) entry.warnings.push("No owner");
    entry.billing = pickNextBilling(occurrencesByCompany.get(companyId) ?? [], today);
  }
  const scheduleByService = new Map(services.map((service) => [service.id, billingScheduleOf(withFeeLine.has(service.id), service.billingDisposition)]));
  return { showBilling, byCompany, scheduleByService, warningsByService };
}
