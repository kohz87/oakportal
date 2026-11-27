import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { PURGE_BATCH_LIMIT } from "./purge-limit";
import { tryPurge } from "./try-purge";

// Hard-deletes generated documents deleted before the cutoff. Skipped: any e-signing envelope or service agreement
// that uses the document, and any task stage outcome that points at it. Batch items and comments cascade. Stored files are kept.
export async function purgeGeneratedDocuments(ctx: Ctx, cutoff: Date): Promise<{ purged: number; skipped: number }> {
  await requirePermission(ctx, "bin", "delete");
  const scoped = getScopedDb(ctx);
  const candidates = await scoped.generatedDocument.findMany({
    where: { deletedAt: { lt: cutoff }, esigningDocuments: { none: {} }, serviceAgreement: { is: null } },
    select: { id: true, title: true },
    take: PURGE_BATCH_LIMIT,
  });
  let purged = 0;
  for (const doc of candidates) {
    const done = await tryPurge(() =>
      scoped.$transaction(async (tx) => {
        if ((await tx.taskStageOutcome.count({ where: { generatedDocumentId: doc.id } })) > 0) return false;
        await tx.generatedDocument.delete({ where: { id: doc.id } });
        await writeAudit(tx, ctx, {
          action: "BIN_PURGED",
          resource: "generation",
          resourceId: doc.id,
          summary: "Removed " + doc.title + " from the recycle bin for good",
        });
        return true;
      }),
    );
    if (done) purged += 1;
  }
  return { purged, skipped: candidates.length - purged };
}
