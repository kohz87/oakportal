import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { detachAutomationsFromForm } from "./detach-automations-from-form";
import { PURGE_BATCH_LIMIT } from "./purge-limit";
import { tryPurge } from "./try-purge";

// Hard-deletes forms deleted before the cutoff. Skipped: any form that has a submission or an uploaded file (those
// answers are records). Fields, drafts, URL health and contact links cascade;
// automations that name the form are paused and let go of it.
export async function purgeForms(ctx: Ctx, cutoff: Date): Promise<{ purged: number; skipped: number }> {
  await requirePermission(ctx, "bin", "delete");
  const scoped = getScopedDb(ctx);
  const candidates = await scoped.form.findMany({
    where: { deletedAt: { lt: cutoff }, submissions: { none: {} }, uploads: { none: {} } },
    select: { id: true, title: true },
    take: PURGE_BATCH_LIMIT,
  });
  let purged = 0;
  for (const form of candidates) {
    const done = await tryPurge(() =>
      scoped.$transaction(async (tx) => {
        await detachAutomationsFromForm(tx, ctx, form.id);
        await tx.form.delete({ where: { id: form.id } });
        await writeAudit(tx, ctx, {
          action: "BIN_PURGED",
          resource: "forms",
          resourceId: form.id,
          summary: "Removed form " + form.title + " from the recycle bin for good",
        });
        return true;
      }),
    );
    if (done) purged += 1;
  }
  return { purged, skipped: candidates.length - purged };
}
