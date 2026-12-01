import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { buildVaultWhere } from "./vault-list-where";
import { NO_RECORD_PIPELINE_STATUS, QUEUE_STATUS_GROUPS, STATUS_FILTER_KEYS, type StatusFilterKey } from "./vault-status-groups";

// Count per queue tile. Each tile counts the whole vault, so the tiles do not change with the other filters.
// One groupBy over the processing records gives every queue tile; "all" is a plain count, because some documents
// (signed copies, for example) have no processing record.
export async function loadVaultStatusCounts(ctx: Ctx): Promise<Record<StatusFilterKey, number>> {
  const scoped = getScopedDb(ctx);
  const [all, approved, groups, withoutRecord] = await Promise.all([
    scoped.document.count({ where: buildVaultWhere({ status: "all" }) }),
    scoped.vaultFinancialExtraction.count({
      where: { reviewStatus: "APPROVED", document: { is: { deletedAt: null, isLatest: true } } },
    }),
    scoped.processingDocument.groupBy({
      by: ["pipelineStatus", "duplicateStatus"],
      where: { document: { is: { deletedAt: null, isLatest: true } } },
      _count: { _all: true },
    }),
    scoped.document.count({ where: { deletedAt: null, isLatest: true, processingDocument: { is: null } } }),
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
  // Documents with no processing record are listed in the NO_RECORD state, so they are counted in that tile.
  for (const key of Object.keys(QUEUE_STATUS_GROUPS) as (keyof typeof QUEUE_STATUS_GROUPS)[]) {
    if ((QUEUE_STATUS_GROUPS[key] as readonly string[]).includes(NO_RECORD_PIPELINE_STATUS)) counts[key] += withoutRecord;
  }
  return counts;
}
