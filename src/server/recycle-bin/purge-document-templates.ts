import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { findReplacedWordTemplates } from "./find-replaced-word-templates";
import { PURGE_BATCH_LIMIT } from "./purge-limit";
import { tryPurge } from "./try-purge";

// Hard-deletes templates deleted before the cutoff. Skipped: any template a generated document, a batch item or an
// e-signing SharePoint filing uses (the filing holds a plain id). Preset items cascade.
// A Word template that was replaced by its Oakportal version is the way back, so only a person deletes it for good, never the nightly job.
export async function purgeDocumentTemplates(ctx: Ctx, cutoff: Date): Promise<{ purged: number; skipped: number }> {
  await requirePermission(ctx, "bin", "delete");
  const scoped = getScopedDb(ctx);
  const kept = ctx.actor === "person" ? [] : [...(await findReplacedWordTemplates(ctx))];
  const candidates = await scoped.documentTemplate.findMany({
    where: { id: { notIn: kept }, deletedAt: { lt: cutoff }, generatedDocuments: { none: {} }, generationBatchItems: { none: {} } },
    select: { id: true, name: true },
    take: PURGE_BATCH_LIMIT,
  });
  let purged = 0;
  for (const template of candidates) {
    const done = await tryPurge(() =>
      scoped.$transaction(async (tx) => {
        if ((await tx.esigningSharePointFiling.count({ where: { templateId: template.id } })) > 0) return false;
        // Restored, or restored and deleted again, since the list was read: it stays.
        if ((await tx.documentTemplate.deleteMany({ where: { id: template.id, deletedAt: { lt: cutoff } } })).count !== 1) return false;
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
