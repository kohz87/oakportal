import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { assertPersonWrite } from "./assert-person-write";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { loadVaultDocumentRow } from "./load-vault-document-row";
import { recordVaultEvent } from "./record-vault-event";
import { syncVersionLatest } from "./sync-version-latest";

// Soft-deletes (deleted = true) or restores (deleted = false) a document. Files and history are kept.
export async function setVaultDeleted(
  ctx: Ctx,
  documentId: string,
  deleted: boolean,
  reason: string | null,
): Promise<{ documentId: string }> {
  assertPersonWrite(ctx);
  await requirePermission(ctx, "vault", "delete");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const { document, processing } = await loadVaultDocumentRow(tx, documentId, { includeDeleted: true });
    if (Boolean(document.deletedAt) === deleted) return { documentId: document.id };
    await tx.document.update({
      where: { id: document.id },
      data: {
        deletedAt: deleted ? new Date() : null,
        deletedReason: deleted ? reason : null,
        deletedById: deleted ? ctx.userId : null,
      },
    });
    await syncVersionLatest(tx, document, deleted);
    await recordVaultEvent(tx, ctx, {
      processingDocumentId: processing.id,
      companyId: document.companyId,
      eventType: deleted ? "DELETED" : "RESTORED",
      reason,
    });
    await writeAudit(tx, ctx, {
      action: deleted ? "DOCUMENT_DELETED" : "DOCUMENT_RESTORED",
      resource: "vault",
      resourceId: document.id,
      summary: (deleted ? "Deleted " : "Restored ") + document.fileName,
    });
    return { documentId: document.id };
  });
}
