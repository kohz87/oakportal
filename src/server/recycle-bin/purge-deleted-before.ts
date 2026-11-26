import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { purgeDocumentTemplates } from "./purge-document-templates";
import { purgeForms } from "./purge-forms";
import { purgeGeneratedDocuments } from "./purge-generated-documents";
import { purgeTemplatePartials } from "./purge-template-partials";

// Hard-deletes what has been in the bin since before the cutoff, for the models whose children allow it. Companies,
// contacts and vault documents are never purged here: their children (and stored files) would be lost.
export async function purgeDeletedBefore(ctx: Ctx, cutoff: Date): Promise<{ purged: number; skipped: number }> {
  await requirePermission(ctx, "bin", "delete");
  const results = [
    await purgeGeneratedDocuments(ctx, cutoff),
    await purgeDocumentTemplates(ctx, cutoff),
    await purgeTemplatePartials(ctx, cutoff),
    await purgeForms(ctx, cutoff),
  ];
  return {
    purged: results.reduce((sum, r) => sum + r.purged, 0),
    skipped: results.reduce((sum, r) => sum + r.skipped, 0),
  };
}
