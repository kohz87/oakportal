import { ACTIVE_COMPANY } from "./active-company-filter";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { effectiveStatusWhere } from "@/server/esigning/effective-status-where";
import { loadCompanyNames } from "@/server/intake/company-names";
import { emptySection } from "./empty-section";
import { HOME_ROW_LIMIT } from "./home-limits";
import type { SectionResult } from "./home-item";
import { instantDayKey } from "./instant-day-key";

// E-signing envelopes a signer declined or that expired before everyone signed. Only Start here uses them, so the
// count is the rows loaded (no separate count query).
export async function loadAttentionEnvelopeItems(ctx: Ctx, companyId?: string): Promise<SectionResult> {
  if (!(await hasPermission(ctx, "esigning", "read"))) return emptySection();
  const scoped = getScopedDb(ctx);
  const where = { ...effectiveStatusWhere(["DECLINED", "EXPIRED"], new Date()), deletedAt: null, ...ACTIVE_COMPANY, ...(companyId ? { companyId } : {}) } as never;
  const rows = await scoped.esigningEnvelope.findMany({
    where,
    orderBy: [{ updatedAt: "asc" }, { id: "asc" }],
    take: HOME_ROW_LIMIT,
    select: { id: true, title: true, status: true, companyId: true, updatedAt: true },
  });
  const names = await loadCompanyNames(ctx, rows.flatMap((row) => (row.companyId ? [row.companyId] : [])));
  return {
    count: rows.length,
    items: rows.map((row) => {
      const declined = row.status === "DECLINED";
      const companyName = row.companyId ? (names.get(row.companyId) ?? null) : null;
      return {
        id: "envelope-" + row.id,
        source: "attention-envelope" as const,
        title: row.title,
        context: declined
          ? "A signer declined. Open the envelope to see what to do next."
          : "Expired. Open it to copy it as a new draft.",
        href: "/documents/esigning/" + row.id,
        tone: "red" as const,
        companyId: row.companyId,
        companyName,
        dayKey: instantDayKey(row.updatedAt),
        pill: "Start here · " + (declined ? "Declined" : "Expired"),
        scoreDrafted: false,
        declined,
      };
    }),
  };
}
