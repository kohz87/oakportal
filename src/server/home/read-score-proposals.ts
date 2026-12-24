import type { getScopedDb } from "@/lib/db/scoped";
import type { ScoreProposalFact } from "./score-work-types";

const LIMIT = 300;
const select = {
  id: true, status: true, createdAt: true, companyId: true, contactId: true, resourceId: true, resource: true,
  title: true, sourceName: true, changes: true,
} as const;

// Agent proposals for Home matching, newest first. Pending drafts and recent decided ones are read separately so a
// crowd of one kind never pushes the other out, and the newest are always the ones kept.
export async function readProposals(scoped: ReturnType<typeof getScopedDb>, since: Date): Promise<ScoreProposalFact[]> {
  const order = [{ createdAt: "desc" as const }, { id: "desc" as const }];
  const [pending, recent] = await Promise.all([
    scoped.proposal.findMany({ where: { sourceKind: "AGENT", status: "PENDING" }, orderBy: order, take: LIMIT, select }),
    scoped.proposal.findMany({
      where: { sourceKind: "AGENT", status: { not: "PENDING" }, createdAt: { gte: since } },
      orderBy: order,
      take: LIMIT,
      select,
    }),
  ]);
  return [...pending, ...recent].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}
