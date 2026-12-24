import { ACTIVE_COMPANY } from "./active-company-filter";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { formatRelativeDateTime } from "@/lib/time/format";
import { aboutCompanyName } from "@/server/intake/agent-proposal/about-company-name";
import { loadProposalAbouts } from "@/server/intake/agent-proposal/load-proposal-abouts";
import { proposalHeading } from "@/server/intake/agent-proposal/proposal-heading";
import { loadCompanyNames } from "@/server/intake/company-names";
import { intakeKindOf } from "@/server/intake/intake-kind";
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
      select: { id: true, title: true, resource: true, source: true, sourceKind: true, sourceName: true, createdAt: true, companyId: true, contactId: true, changes: true },
    }),
  ]);
  // As in the inbox (listIntakeItems): the company of an agent's proposal is named only to a person who may read companies.
  const [agents, others] = [rows.filter((row) => intakeKindOf(row) === "AGENT"), rows.filter((row) => intakeKindOf(row) !== "AGENT")];
  const [names, abouts] = await Promise.all([loadCompanyNames(ctx, others.flatMap((row) => (row.companyId ? [row.companyId] : []))), loadProposalAbouts(ctx, agents)]);
  return {
    count,
    items: rows.map((row) => {
      const companyName = row.companyId ? (intakeKindOf(row) === "AGENT" ? aboutCompanyName(abouts.get(row.id)) : (names.get(row.companyId) ?? null)) : null;
      return {
        id: "proposal-" + row.id,
        source: "pending-approval" as const,
        title: proposalHeading(row),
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
