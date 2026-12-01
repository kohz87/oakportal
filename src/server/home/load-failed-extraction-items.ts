import { ACTIVE_COMPANY } from "./active-company-filter";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { loadCompanyNames } from "@/server/intake/company-names";
import { emptySection } from "./empty-section";
import { HOME_ROW_LIMIT } from "./home-limits";
import type { SectionResult } from "./home-item";
import { instantDayKey } from "./instant-day-key";
import { readableFileTitle } from "./readable-file-title";

// Vault documents whose text or details could not be read. The model's reply is never shown.
export async function loadFailedExtractionItems(ctx: Ctx, companyId?: string): Promise<SectionResult> {
  if (!(await hasPermission(ctx, "vault", "read"))) return emptySection();
  const scoped = getScopedDb(ctx);
  const where = { extractionStatus: "FAILED", isLatest: true, deletedAt: null, ...ACTIVE_COMPANY, ...(companyId ? { companyId } : {}) };
  const [count, rows] = await Promise.all([
    scoped.document.count({ where }),
    scoped.document.findMany({
      where,
      orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
      take: HOME_ROW_LIMIT,
      select: { id: true, fileName: true, companyId: true, updatedAt: true },
    }),
  ]);
  const names = await loadCompanyNames(ctx, rows.flatMap((row) => (row.companyId ? [row.companyId] : [])));
  return {
    count,
    items: rows.map((row) => {
      const companyName = row.companyId ? (names.get(row.companyId) ?? null) : null;
      return {
        id: "extraction-" + row.id,
        source: "failed-extraction" as const,
        title: readableFileTitle(row.fileName),
        context: "Could not be read. Check the file, or enter its details by hand.",
        href: "/documents/vault/" + row.id,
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
