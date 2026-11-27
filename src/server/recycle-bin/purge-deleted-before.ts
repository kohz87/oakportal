import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { PermissionError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { purgeDocumentTemplates } from "./purge-document-templates";
import { purgeForms } from "./purge-forms";
import { purgeGeneratedDocuments } from "./purge-generated-documents";
import { purgeTemplatePartials } from "./purge-template-partials";

// Hard-deletes what has been in the bin since before the cutoff, for the models whose children allow it. Companies,
// contacts and vault documents are never purged here: their children (and stored files) would be lost.
// An irreversible bulk delete: agents are refused, each purge writes its own audit row, and one summary row records the run.
// Each kind takes a bounded batch per run (see PURGE_BATCH_LIMIT).
export async function purgeDeletedBefore(ctx: Ctx, cutoff: Date): Promise<{ purged: number; skipped: number }> {
  if (ctx.actor === "agent") throw new PermissionError("Agents cannot empty the recycle bin. A person has to do this.");
  await requirePermission(ctx, "bin", "delete");
  const results = [
    await purgeGeneratedDocuments(ctx, cutoff),
    await purgeDocumentTemplates(ctx, cutoff),
    await purgeTemplatePartials(ctx, cutoff),
    await purgeForms(ctx, cutoff),
  ];
  const purged = results.reduce((sum, r) => sum + r.purged, 0);
  const skipped = results.reduce((sum, r) => sum + r.skipped, 0);
  await getScopedDb(ctx).$transaction((tx) =>
    writeAudit(tx, ctx, {
      action: "BIN_PURGE_RUN",
      resource: "bin",
      summary: "Emptied the recycle bin: " + purged + " removed for good, " + skipped + " kept because other records use them",
      after: { purged, skipped, cutoff: cutoff.toISOString() },
    }),
  );
  return { purged, skipped };
}
