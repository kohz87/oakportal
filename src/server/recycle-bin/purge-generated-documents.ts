import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { discardDocumentFiles } from "@/server/generation/versions/discard-document-files";
import { listDocumentFiles, type DocumentFiles } from "@/server/generation/versions/list-document-files";
import { PURGE_BATCH_LIMIT } from "./purge-limit";
import { tryPurge } from "./try-purge";

// Hard-deletes generated documents deleted before the cutoff. Skipped: any e-signing envelope or service agreement
// that uses the document, and any task stage outcome that points at it. Batch items, comments and
// versions cascade. Its Word files and PDFs, those of its versions included, are removed too: they hold what it said, ID numbers and all.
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
    let files: DocumentFiles = { fileIds: [], assetKeys: [] };
    const done = await tryPurge(() =>
      scoped.$transaction(async (tx) => {
        if ((await tx.taskStageOutcome.count({ where: { generatedDocumentId: doc.id } })) > 0) return false;
        files = await listDocumentFiles(tx, ctx, doc.id);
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
    if (!done) continue;
    purged += 1;
    await discardDocumentFiles(ctx, files);
  }
  return { purged, skipped: candidates.length - purged };
}
