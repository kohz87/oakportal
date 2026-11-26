import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { buildCompanyWhere } from "./company-filter-where";
import { COMPANY_STAGES, companyFilterSchema } from "./schemas";

export type CompanyStageCounts = Record<(typeof COMPANY_STAGES)[number], number>;

// Counts companies per stage for the search and owner filters. The stage filter is not applied,
// so every stage shows a count. Stages with no companies are zero.
export async function companyStageCounts(ctx: Ctx, input: unknown): Promise<CompanyStageCounts> {
  const filters = parseOrThrow(companyFilterSchema, input);
  await requirePermission(ctx, "companies", "read");
  const where = await buildCompanyWhere(ctx, filters);
  const groups = await getScopedDb(ctx).company.groupBy({ by: ["stage"], where, _count: { _all: true } });
  const counts = Object.fromEntries(COMPANY_STAGES.map((stage) => [stage, 0])) as CompanyStageCounts;
  for (const group of groups) counts[group.stage] = group._count._all;
  return counts;
}
