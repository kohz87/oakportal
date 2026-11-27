import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { PURGE_BATCH_LIMIT } from "./purge-limit";
import { tryPurge } from "./try-purge";

// Hard-deletes templates deleted before the cutoff. Skipped: any template a generated document, a batch item or an
// e-signing SharePoint filing uses (the filing holds a plain id). Preset items cascade.
export async function purgeDocumentTemplates(ctx: Ctx, cutoff: Date): Promise<{ purged: number; skipped: number }> {
  await requirePermission(ctx, "bin", "delete");
  const scoped = getScopedDb(ctx);
  const candidates = await scoped.documentTemplate.findMany({
    where: { deletedAt: { lt: cutoff }, generatedDocuments: { none: {} }, generationBatchItems: { none: {} } },
    select: { id: true, name: true },
    take: PURGE_BATCH_LIMIT,
  });
  let purged = 0;
  for (const template of candidates) {
    const done = await tryPurge(() =>
      scoped.$transaction(async (tx) => {
        if ((await tx.esigningSharePointFiling.count({ where: { templateId: template.id } })) > 0) return false;
        await tx.documentTemplate.delete({ where: { id: template.id } });
        await writeAudit(tx, ctx, {
          action: "BIN_PURGED",
          resource: "templates",
          resourceId: template.id,
          summary: "Removed template " + template.name + " from the recycle bin for good",
        });
        return true;
      }),
    );
    if (done) purged += 1;
  }
  return { purged, skipped: candidates.length - purged };
}
