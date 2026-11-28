import { ACTIVE_COMPANY } from "./active-company-filter";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { loadCompanyNames } from "@/server/intake/company-names";
import { emptySection } from "./empty-section";
import { HOME_ROW_LIMIT } from "./home-limits";
import type { SectionResult } from "./home-item";
import { instantDayKey } from "./instant-day-key";

// Completed envelopes whose signed copy did not finish being made.
export async function loadFailedEnvelopeItems(ctx: Ctx, companyId?: string): Promise<SectionResult> {
  if (!(await hasPermission(ctx, "esigning", "read"))) return emptySection();
  const scoped = getScopedDb(ctx);
  const where = { pdfGenerationStatus: "FAILED" as const, deletedAt: null, ...ACTIVE_COMPANY, ...(companyId ? { companyId } : {}) };
  const [count, rows] = await Promise.all([
    scoped.esigningEnvelope.count({ where }),
    scoped.esigningEnvelope.findMany({
      where,
      orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
      take: HOME_ROW_LIMIT,
      select: { id: true, title: true, companyId: true, updatedAt: true },
    }),
  ]);
  const names = await loadCompanyNames(ctx, rows.flatMap((row) => (row.companyId ? [row.companyId] : [])));
  return {
    count,
    items: rows.map((row) => {
      const companyName = row.companyId ? (names.get(row.companyId) ?? null) : null;
      return {
        id: "signed-" + row.id,
        source: "failed-envelope" as const,
        title: row.title,
        context: "The signed copy did not finish. Open the envelope to see its status.",
        href: "/documents/esigning/" + row.id,
        tone: "red" as const,
        companyId: row.companyId,
        companyName,
        dayKey: instantDayKey(row.updatedAt),
        pill: null,
        scoreDrafted: false,
      };
    }),
  };
}
