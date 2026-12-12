import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { buildVaultWhere, type VaultListFilters } from "./vault-list-where";
import { QUEUE_STATUS_GROUPS, STATUS_FILTER_KEYS, type StatusFilterKey } from "./vault-status-groups";

// Count per queue tile. Each tile counts the documents the search, category and company filters leave, so the tiles
// agree with the list under them; they never follow the status itself (that is what the tiles choose).
// One groupBy over the processing records gives the queue tiles; "all" is a plain count, because some documents
// (signed copies, for example) have no processing record. "review" is counted with the list's own filter, which
// leaves out approved readings.
export async function loadVaultStatusCounts(ctx: Ctx, narrow: Pick<VaultListFilters, "category" | "companyId" | "q"> = {}): Promise<Record<StatusFilterKey, number>> {
  const scoped = getScopedDb(ctx);
  const documentWhere = buildVaultWhere({ status: "all", ...narrow });
  const [all, approved, review, groups] = await Promise.all([
    scoped.document.count({ where: documentWhere }),
    scoped.vaultFinancialExtraction.count({
      where: { reviewStatus: "APPROVED", document: { is: documentWhere } },
    }),
    scoped.document.count({ where: buildVaultWhere({ status: "review", ...narrow }) }),
    scoped.processingDocument.groupBy({
      by: ["pipelineStatus", "duplicateStatus"],
      where: { document: { is: documentWhere } },
      _count: { _all: true },
    }),
  ]);
  const counts = Object.fromEntries(STATUS_FILTER_KEYS.map((key) => [key, 0])) as Record<StatusFilterKey, number>;
  counts.all = all;
  counts.approved = approved;
  for (const group of groups) {
    const n = group._count._all;
    if (group.duplicateStatus === "SUSPECTED") counts.duplicates += n;
    for (const key of Object.keys(QUEUE_STATUS_GROUPS) as (keyof typeof QUEUE_STATUS_GROUPS)[]) {
      if ((QUEUE_STATUS_GROUPS[key] as readonly string[]).includes(group.pipelineStatus)) counts[key] += n;
    }
  }
  counts.review = review;
  return counts;
}
