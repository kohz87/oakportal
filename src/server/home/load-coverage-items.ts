import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { loadCompanyNames } from "@/server/intake/company-names";
import { emptySection } from "./empty-section";
import { HOME_ROW_LIMIT } from "./home-limits";
import type { SectionResult, HomeItem } from "./home-item";
import { toItem } from "./to-coverage-item";

export interface CoverageSections {
  // Every open issue: the count and the first rows (Need a fix).
  all: SectionResult;
  // The oldest blocking (ERROR) issues, as Start here candidates.
  blocking: HomeItem[];
}

// Open billing coverage issues, read once for both Start here (blocking ones) and Need a fix (all of them).
export async function loadCoverageItems(ctx: Ctx, companyId?: string): Promise<CoverageSections> {
  if (!(await hasPermission(ctx, "billing", "read"))) return { all: emptySection(), blocking: [] };
  const scoped = getScopedDb(ctx);
  const scope = { company: { deletedAt: null }, ...(companyId ? { companyId } : {}) };
  const select = { id: true, type: true, severity: true, companyId: true, firstDetectedAt: true } as const;
  const orderBy = [{ firstDetectedAt: "asc" as const }, { id: "asc" as const }];
  const [count, rows, blockingRows] = await Promise.all([
    scoped.billingCoverageIssue.count({ where: { resolvedAt: null, ...scope } }),
    scoped.billingCoverageIssue.findMany({ where: { resolvedAt: null, ...scope }, orderBy, take: HOME_ROW_LIMIT, select }),
    scoped.billingCoverageIssue.findMany({
      where: { resolvedAt: null, severity: "ERROR", ...scope },
      orderBy,
      take: HOME_ROW_LIMIT,
      select,
    }),
  ]);
  const names = await loadCompanyNames(ctx, [...rows, ...blockingRows].map((row) => row.companyId));
  return {
    all: { count, items: rows.map((row) => toItem(row, names.get(row.companyId) ?? null, false)) },
    blocking: blockingRows.map((row) => toItem(row, names.get(row.companyId) ?? null, true)),
  };
}
