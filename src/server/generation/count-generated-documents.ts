import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

export interface GeneratedCounts {
  all: number;
  DRAFT: number;
  FINALIZED: number;
  ARCHIVED: number;
}

// How many generated documents are in each status (only those of one company or batch when given). "All" leaves out archived ones, as the list does.
export async function countGeneratedDocuments(ctx: Ctx, batchId?: string, companyId?: string): Promise<GeneratedCounts> {
  await requirePermission(ctx, "generation", "read");
  const groups = await getScopedDb(ctx).generatedDocument.groupBy({ by: ["status"], where: { deletedAt: null, ...(companyId ? { companyId } : {}), ...(batchId ? { batchItem: { batchId } } : {}) }, _count: { _all: true } });
  const counts: GeneratedCounts = { all: 0, DRAFT: 0, FINALIZED: 0, ARCHIVED: 0 };
  for (const group of groups) {
    if (group.status === "DRAFT" || group.status === "FINALIZED" || group.status === "ARCHIVED") counts[group.status] = group._count._all;
  }
  counts.all = counts.DRAFT + counts.FINALIZED;
  return counts;
}
