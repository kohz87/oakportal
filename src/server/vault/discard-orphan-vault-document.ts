import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";

// Moves a vault document to the bin when the step after its upload failed (for example the request item could not be
// marked received). Internal compensation, not a staff action: it needs no permission and never throws, so it
// cannot hide the error that caused it. The file stays until the bin is emptied.
export async function discardOrphanVaultDocument(ctx: Ctx, documentId: string, reason: string): Promise<void> {
  try {
    await getScopedDb(ctx).$transaction(async (tx) => {
      await tx.document.updateMany({
        where: { id: documentId, deletedAt: null },
        data: { deletedAt: new Date(), deletedReason: reason },
      });
      await writeAudit(tx, ctx, {
        action: "DOCUMENT_DELETED",
        resource: "vault",
        resourceId: documentId,
        summary: "Binned an upload that could not be linked: " + reason,
      });
    });
  } catch (err) {
    logUnexpectedError("Could not bin an orphaned upload", err);
  }
}
