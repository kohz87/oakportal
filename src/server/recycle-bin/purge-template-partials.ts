import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { loadAgreementScopes } from "@/server/templates/clear/load-agreement-scopes";
import { partialUsageCounts } from "@/server/templates/partial-usage";
import { PURGE_BATCH_LIMIT } from "./purge-limit";
import { startedBatchSections } from "./started-batch-sections";
import { tryPurge } from "./try-purge";

// Hard-deletes sections deleted before the cutoff. Skipped: one a service agreement needs, also to go back to its agreed wording (loadAgreementScopes), or a service variant's
// scope of work points at (the variant holds a plain id, so it is checked here), one that a template still prints, live or in
// the recycle bin itself (a template that stays there because a document points at it must come back whole), or a batch that was started and is not made yet, by the version it was started with.
export async function purgeTemplatePartials(ctx: Ctx, cutoff: Date): Promise<{ purged: number; skipped: number }> {
  await requirePermission(ctx, "bin", "delete");
  const scoped = getScopedDb(ctx);
  const candidates = await scoped.templatePartial.findMany({
    where: { deletedAt: { lt: cutoff }, serviceAgreementItems: { none: {} } },
    select: { id: true, name: true },
    take: PURGE_BATCH_LIMIT,
  });
  const [usage, started, agreed] = await Promise.all([partialUsageCounts(ctx, true), startedBatchSections(ctx), loadAgreementScopes(scoped)]);
  let purged = 0;
  for (const partial of candidates) {
    if ((usage.get(partial.name) ?? 0) > 0 || started.has(partial.id) || agreed.has(partial.id)) continue;
    const done = await tryPurge(() =>
      scoped.$transaction(async (tx) => {
        if ((await tx.serviceVariant.count({ where: { sowPartialId: partial.id } })) > 0) return false;
        // Restored, or restored and deleted again, since the list was read: it stays.
        if ((await tx.templatePartial.deleteMany({ where: { id: partial.id, deletedAt: { lt: cutoff } } })).count !== 1) return false;
        await writeAudit(tx, ctx, {
          action: "BIN_PURGED",
          resource: "partials",
          resourceId: partial.id,
          summary: "Removed section " + partial.name + " from the recycle bin for good",
        });
        return true;
      }),
    );
    if (done) purged += 1;
  }
  return { purged, skipped: candidates.length - purged };
}
