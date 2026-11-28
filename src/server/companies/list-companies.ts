import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadUserNames } from "@/lib/workspace/load-user-names";
import { buildCompanyWhere } from "./company-filter-where";
import { companyStageCounts } from "./company-stage-counts";
import { listCompaniesSchema } from "./schemas";

// Lists companies (live only unless includeDeleted) with per-stage counts for the same search and owner filters.
export async function listCompanies(ctx: Ctx, input: unknown) {
  const args = parseOrThrow(listCompaniesSchema, input);
  await requirePermission(ctx, "companies", "read");
  const where = await buildCompanyWhere(ctx, args);
  if (args.stage) where.stage = args.stage;
  const scoped = getScopedDb(ctx);
  const [found, total, stageCounts] = await Promise.all([
    scoped.company.findMany({
      where,
      orderBy: [{ name: "asc" }, { id: "asc" }],
      skip: ((args.page ?? 1) - 1) * (args.limit ?? 100),
      take: args.limit ?? 100,
      select: {
        id: true,
        name: true,
        uen: true,
        entityType: true,
        currentOfficerCount: true,
        currentShareholderCount: true,
        stage: true,
        riskRating: true,
        status: true,
        ownerUserId: true,
        financialYearEndDay: true,
        financialYearEndMonth: true,
        homeCurrency: true,
        paidUpCapitalCents: true,
        paidUpCapitalCurrency: true,
        incorporationDate: true,
        issuedCapitalCents: true,
        issuedCapitalCurrency: true,
      },
    }),
    scoped.company.count({ where }),
    companyStageCounts(ctx, args),
  ]);
  const addresses = await scoped.companyAddress.findMany({
    where: { companyId: { in: found.map((row) => row.id) }, addressType: "REGISTERED_OFFICE", isCurrent: true },
    select: { companyId: true, fullAddress: true },
  });
  const addressOf = new Map(addresses.map((row) => [row.companyId, row.fullAddress]));
  const owners = await loadUserNames(ctx, found.flatMap((row) => (row.ownerUserId ? [row.ownerUserId] : [])));
  const rows = found.map((row) => ({
    id: row.id,
    name: row.name,
    uen: row.uen,
    entityType: row.entityType,
    officerCount: row.currentOfficerCount,
    shareholderCount: row.currentShareholderCount,
    stage: row.stage,
    riskRating: row.riskRating,
    financialYearEnd: { day: row.financialYearEndDay, month: row.financialYearEndMonth },
    ownerName: row.ownerUserId ? (owners.get(row.ownerUserId) ?? null) : null,
    status: row.status,
    address: addressOf.get(row.id) ?? null,
    currency: row.homeCurrency,
    paidUpCapitalCents: row.paidUpCapitalCents === null ? null : Number(row.paidUpCapitalCents),
    paidUpCapitalCurrency: row.paidUpCapitalCurrency,
    incorporationDate: row.incorporationDate ? row.incorporationDate.toISOString() : null,
    issuedCapitalCents: row.issuedCapitalCents === null ? null : Number(row.issuedCapitalCents),
    issuedCapitalCurrency: row.issuedCapitalCurrency,
  }));
  return { rows, total, stageCounts };
}
