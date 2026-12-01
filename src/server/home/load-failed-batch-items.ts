import { ACTIVE_PRIMARY_COMPANY } from "./active-company-filter";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { loadCompanyNames } from "@/server/intake/company-names";
import { generatedBatchHref } from "@/lib/links/generated-batch-href";
import { emptySection } from "./empty-section";
import { HOME_ROW_LIMIT } from "./home-limits";
import type { SectionResult } from "./home-item";
import { instantDayKey } from "./instant-day-key";

// Document generation batches that stopped with a failure. The error text is not shown.
export async function loadFailedBatchItems(ctx: Ctx, companyId?: string): Promise<SectionResult> {
  if (!(await hasPermission(ctx, "generation", "read"))) return emptySection();
  const scoped = getScopedDb(ctx);
  const where = { status: "FAILED" as const, deletedAt: null, ...ACTIVE_PRIMARY_COMPANY, ...(companyId ? { primaryCompanyId: companyId } : {}) };
  const [count, rows] = await Promise.all([
    scoped.documentGenerationBatch.count({ where }),
    scoped.documentGenerationBatch.findMany({
      where,
      orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
      take: HOME_ROW_LIMIT,
      select: { id: true, primaryCompanyId: true, updatedAt: true },
    }),
  ]);
  const names = await loadCompanyNames(ctx, rows.flatMap((row) => (row.primaryCompanyId ? [row.primaryCompanyId] : [])));
  return {
    count,
    items: rows.map((row) => {
      const companyName = row.primaryCompanyId ? (names.get(row.primaryCompanyId) ?? null) : null;
      return {
        id: "batch-" + row.id,
        source: "failed-batch" as const,
        title: companyName ? companyName + " · document batch" : "Document batch",
        context: "Generation did not finish. Open Document generation to see what needs another try.",
        href: generatedBatchHref(row.id),
        tone: "red" as const,
        companyId: row.primaryCompanyId,
        companyName,
        dayKey: instantDayKey(row.updatedAt),
        pill: null,
        scoreDrafted: false,
      };
    }),
  };
}
