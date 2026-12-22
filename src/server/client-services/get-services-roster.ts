import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { rosterSchema } from "./schemas";
import { pickRosterCell } from "./pick-roster-cell";
import { rosterServiceWhere } from "./roster-service-where";
import { groupServicesByFamily } from "./group-services-by-family";
import { loadRosterSignals } from "./load-roster-signals";
import { countServicesByStatus } from "./count-services-by-status";
import { loadNextDeadlineDays } from "./load-next-deadline-days";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";

// Services page. The roster has one row per company and one column per active service family, each cell the company's
// service in that family; byFamily lists the same services grouped by family, and serviceRows one row each. All follow the
// status switch (Active, Paused, Ended, Archived), the search (company name, UEN or service name) and the family. When a status
// other than Active, a search or a family is on, only companies with a matching service are listed. The Services page pages
// services, not companies: it picks the page's ids first (pageSortedServiceIds) and passes them as serviceIds, so only those
// services and their companies are read. Without serviceIds, companies come a page at a time (limit per page, from page 1) and
// totalCompanies counts them all. With companyId, only that company and its services.
export async function getServicesRoster(ctx: Ctx, input: unknown) {
  const args = parseOrThrow(rosterSchema, input);
  await requirePermission(ctx, "services", "read");
  const scoped = getScopedDb(ctx);
  const byIds = args.serviceIds !== undefined;
  const filtered = byIds || args.status !== "active" || Boolean(args.q) || Boolean(args.family);
  // The family chip is part of the match, so a page holds only companies that have a service in that family (it was cut after the page before).
  const serviceWhere = {
    ...rosterServiceWhere(args.status, args.q, args.companyId),
    ...(args.family ? { familyName: args.family } : {}),
    ...(byIds ? { id: { in: args.serviceIds } } : {}),
  };
  // Only the companies of the page asked for are read, and only their services: when a status other than Active or a
  // search is on, the companies are those with a matching service (the database decides), a page at a time.
  const oneCompany = args.companyId ? { id: args.companyId } : {};
  const companyWhere = filtered ? { deletedAt: null, ...oneCompany, clientServices: { some: serviceWhere } } : { deletedAt: null, ...oneCompany };
  const [companies, totalCompanies, families] = await Promise.all([
    scoped.company.findMany({
      where: companyWhere,
      orderBy: [{ name: "asc" }, { id: "asc" }],
      skip: (args.page - 1) * args.limit,
      take: args.limit,
      select: { id: true, name: true, uen: true, ownerUserId: true },
    }),
    scoped.company.count({ where: companyWhere }),
    scoped.serviceFamily.findMany({
      where: { isActive: true, deletedAt: null },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true, displayColor: true },
    }),
  ]);
  const company = new Map(companies.map((c) => [c.id, c]));
  const shown = new Set(companies.map((c) => c.id));
  const services = companies.length === 0 ? [] : await scoped.clientService.findMany({
    where: { ...serviceWhere, companyId: { in: [...shown] } },
    select: { id: true, companyId: true, serviceVariantId: true, serviceName: true, familyName: true, status: true, billingDisposition: true, serviceCadence: true, customCadenceLabel: true, startDate: true },
  });
  const servicesByCompany = new Map<string, typeof services>();
  for (const s of services) servicesByCompany.set(s.companyId, [...(servicesByCompany.get(s.companyId) ?? []), s]);
  const variants = await scoped.serviceVariant.findMany({
    where: { id: { in: [...new Set(services.map((s) => s.serviceVariantId))] } },
    select: { id: true, familyId: true },
  });
  const familyByVariant = new Map(variants.map((v) => [v.id, v.familyId]));
  const signals = await loadRosterSignals(
    ctx,
    services,
    new Set(companies.filter((c) => c.ownerUserId === null).map((c) => c.id)),
  );
  const rows = companies.map((c) => {
    const mine = servicesByCompany.get(c.id) ?? [];
    const cells: Record<string, ReturnType<typeof pickRosterCell<(typeof mine)[number]>>> = {};
    for (const family of families) {
      cells[family.id] = pickRosterCell(mine.filter((s) => familyByVariant.get(s.serviceVariantId) === family.id));
    }
    const signal = signals.byCompany.get(c.id);
    return { companyId: c.id, companyName: c.name, cells, warnings: signal?.warnings ?? [], billing: signal?.billing ?? null };
  });
  const byFamily = groupServicesByFamily(
    services
      .map((s) => ({ id: s.id, companyId: s.companyId, companyName: company.get(s.companyId)!.name, uen: company.get(s.companyId)!.uen, serviceName: s.serviceName, familyName: s.familyName, status: s.status })),
  );
  const shownServices = services;
  const [nextDays, statusCounts] = await Promise.all([loadNextDeadlineDays(ctx, shownServices.map((s) => s.id)), countServicesByStatus(ctx, { q: args.q, family: args.family, companyId: args.companyId })]);
  // One row per service for the Services table; warnings are the service's own, billing is the company's next.
  const serviceRows = shownServices
    .map((s) => {
      const signal = signals.byCompany.get(s.companyId);
      return {
        id: s.id,
        companyId: s.companyId,
        companyName: company.get(s.companyId)!.name,
        familyName: s.familyName,
        serviceName: s.serviceName,
        status: s.status,
        cadence: s.serviceCadence,
        customCadenceLabel: s.customCadenceLabel,
        startDay: storedDayKey(s.startDate),
        nextDeadlineDay: nextDays.get(s.id)?.day ?? null,
        nextDeadlineRuleCode: nextDays.get(s.id)?.ruleCode ?? null,
        nextDeadlineRuleName: nextDays.get(s.id)?.ruleName ?? null,
        nextDeadlineLinked: nextDays.get(s.id)?.linked ?? true,
        warnings: signals.warningsByService.get(s.id) ?? [],
        billing: signal?.billing ?? null,
        billingSchedule: signals.scheduleByService.get(s.id) ?? "NONE",
      };
    })
    .sort((a, b) => a.companyName.localeCompare(b.companyName) || a.serviceName.localeCompare(b.serviceName));
  return { families, rows, byFamily, serviceRows, statusCounts, showBilling: signals.showBilling, totalCompanies, pageSize: args.limit };
}
