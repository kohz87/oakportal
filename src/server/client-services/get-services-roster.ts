import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { rosterSchema } from "./schemas";
import { pickRosterCell } from "./pick-roster-cell";
import { serviceStatusWhere } from "./service-status-where";
import { matchesServiceSearch } from "./matches-service-search";
import { groupServicesByFamily } from "./group-services-by-family";
import { loadRosterSignals } from "./load-roster-signals";
import { countServicesByStatus } from "./count-services-by-status";
import { loadNextDeadlineDays } from "./load-next-deadline-days";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";

// Services page. The roster has one row per company and one column per active service family, each cell the company's
// service in that family; byFamily lists the same services grouped by family. Both follow the status switch (Active,
// Paused, Ended, Archived) and the search, which matches company name, UEN or service name. When a status other than
// Active or a search is on, only companies with a matching service are listed. Companies come a page at a time (limit per
// page, from page 1); totalCompanies counts them all so the page can show a pager.
export async function getServicesRoster(ctx: Ctx, input: unknown) {
  const args = parseOrThrow(rosterSchema, input);
  await requirePermission(ctx, "services", "read");
  const scoped = getScopedDb(ctx);
  const filtered = args.status !== "active" || Boolean(args.q);
  const [allCompanies, families, statusServices] = await Promise.all([
    scoped.company.findMany({ where: { deletedAt: null }, orderBy: [{ name: "asc" }, { id: "asc" }], select: { id: true, name: true, uen: true, ownerUserId: true } }),
    scoped.serviceFamily.findMany({
      where: { isActive: true, deletedAt: null },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true, displayColor: true },
    }),
    scoped.clientService.findMany({
      where: serviceStatusWhere(args.status),
      select: { id: true, companyId: true, serviceVariantId: true, serviceName: true, familyName: true, status: true, billingDisposition: true, serviceCadence: true, customCadenceLabel: true, startDate: true },
    }),
  ]);
  const company = new Map(allCompanies.map((c) => [c.id, c]));
  const services = statusServices.filter((s) => {
    const owner = company.get(s.companyId);
    return owner !== undefined && matchesServiceSearch(args.q, { serviceName: s.serviceName, companyName: owner.name, uen: owner.uen });
  });
  const withServices = new Set(services.map((s) => s.companyId));
  const matching = allCompanies.filter((c) => !filtered || withServices.has(c.id));
  const companies = matching.slice((args.page - 1) * args.limit, args.page * args.limit);
  const shown = new Set(companies.map((c) => c.id));
  const variants = await scoped.serviceVariant.findMany({
    where: { id: { in: [...new Set(services.map((s) => s.serviceVariantId))] } },
    select: { id: true, familyId: true },
  });
  const familyByVariant = new Map(variants.map((v) => [v.id, v.familyId]));
  const signals = await loadRosterSignals(
    ctx,
    services.filter((s) => shown.has(s.companyId)),
    new Set(companies.filter((c) => c.ownerUserId === null).map((c) => c.id)),
  );
  const rows = companies.map((c) => {
    const mine = services.filter((s) => s.companyId === c.id);
    const cells: Record<string, ReturnType<typeof pickRosterCell<(typeof mine)[number]>>> = {};
    for (const family of families) {
      cells[family.id] = pickRosterCell(mine.filter((s) => familyByVariant.get(s.serviceVariantId) === family.id));
    }
    const signal = signals.byCompany.get(c.id);
    return { companyId: c.id, companyName: c.name, cells, warnings: signal?.warnings ?? [], billing: signal?.billing ?? null };
  });
  const byFamily = groupServicesByFamily(
    services
      .filter((s) => shown.has(s.companyId))
      .map((s) => ({ id: s.id, companyId: s.companyId, companyName: company.get(s.companyId)!.name, uen: company.get(s.companyId)!.uen, serviceName: s.serviceName, familyName: s.familyName, status: s.status })),
  );
  const shownServices = services.filter((s) => shown.has(s.companyId));
  const [nextDays, statusCounts] = await Promise.all([loadNextDeadlineDays(ctx, shownServices.map((s) => s.id)), countServicesByStatus(ctx)]);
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
        warnings: signals.warningsByService.get(s.id) ?? [],
        billing: signal?.billing ?? null,
        billingSchedule: signals.scheduleByService.get(s.id) ?? "NONE",
      };
    })
    .sort((a, b) => a.companyName.localeCompare(b.companyName) || a.serviceName.localeCompare(b.serviceName));
  return { families, rows, byFamily, serviceRows, statusCounts, showBilling: signals.showBilling, totalCompanies: matching.length, pageSize: args.limit };
}
