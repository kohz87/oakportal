import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { cancelledLetterWhere } from "./cancelled-letter-where";
import { listedLetterWhere } from "./listed-letter-where";

export interface GeneratedCounts {
  all: number;
  DRAFT: number;
  FINALIZED: number;
  ARCHIVED: number;
}

// How many generated documents are in each status (only those of one company or batch when given). "All" leaves out archived ones, as the list does; the letter of a cancelled draft counts as one.
export async function countGeneratedDocuments(ctx: Ctx, batchId?: string, companyId?: string): Promise<GeneratedCounts> {
  await requirePermission(ctx, "generation", "read");
  const db = getScopedDb(ctx).generatedDocument;
  const where = { deletedAt: null, ...listedLetterWhere(), ...(companyId ? { companyId } : {}), ...(batchId ? { batchItem: { batchId } } : {}) };
  const [groups, cancelled] = await Promise.all([
    db.groupBy({ by: ["status"], where: { ...where, AND: { NOT: cancelledLetterWhere() } }, _count: { _all: true } }),
    db.count({ where: { ...where, AND: cancelledLetterWhere() } }),
  ]);
  const counts: GeneratedCounts = { all: 0, DRAFT: 0, FINALIZED: 0, ARCHIVED: 0 };
  for (const group of groups) {
    if (group.status === "DRAFT" || group.status === "FINALIZED" || group.status === "ARCHIVED") counts[group.status] = group._count._all;
  }
  counts.ARCHIVED += cancelled;
  counts.all = counts.DRAFT + counts.FINALIZED;
  return counts;
}
