import { ACTIVE_COMPANY } from "./active-company-filter";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { formatRelativeDateTime } from "@/lib/time/format";
import { fallbackIntakeTitle } from "@/server/intake/fallback-intake-title";
import { loadCompanyNames } from "@/server/intake/company-names";
import { emptySection } from "./empty-section";
import { HOME_ROW_LIMIT } from "./home-limits";
import type { SectionResult } from "./home-item";
import { instantDayKey } from "./instant-day-key";
import { proposalSourceLabel } from "./proposal-source-label";

// Proposals waiting for a person to approve, oldest first. Only for people who can approve intake.
export async function loadPendingProposals(ctx: Ctx, companyId?: string): Promise<SectionResult> {
  if (!(await hasPermission(ctx, "intake", "approve"))) return emptySection();
  const scoped = getScopedDb(ctx);
  const where = { status: "PENDING" as const, ...ACTIVE_COMPANY, ...(companyId ? { companyId } : {}) };
  const [count, rows] = await Promise.all([
    scoped.proposal.count({ where }),
    scoped.proposal.findMany({
      where,
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      take: HOME_ROW_LIMIT,
      select: { id: true, title: true, resource: true, source: true, sourceName: true, createdAt: true, companyId: true },
    }),
  ]);
  const names = await loadCompanyNames(ctx, rows.flatMap((row) => (row.companyId ? [row.companyId] : [])));
  return {
    count,
    items: rows.map((row) => {
      const companyName = row.companyId ? (names.get(row.companyId) ?? null) : null;
      return {
        id: "proposal-" + row.id,
        source: "pending-approval" as const,
        title: row.title ?? fallbackIntakeTitle(row.resource),
        context: proposalSourceLabel(row.source) + " · " + formatRelativeDateTime(row.createdAt),
        href: "/documents/intake",
        tone: "amber" as const,
        companyId: row.companyId,
        companyName,
        dayKey: instantDayKey(row.createdAt),
        pill: "Start here · Waiting for you",
        scoreDrafted: row.source === "SCORE",
      };
    }),
  };
}
