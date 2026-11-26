import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { assertPersonWrite } from "./assert-person-write";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadVaultDocumentRow } from "./load-vault-document-row";
import { recordVaultEvent } from "./record-vault-event";
import { removeTagSchema } from "./schemas";

// Takes a tag off a document. The tag itself stays for other documents.
export async function removeVaultTag(ctx: Ctx, input: unknown): Promise<void> {
  assertPersonWrite(ctx);
  const valid = parseOrThrow(removeTagSchema, input);
  await requirePermission(ctx, "vault", "update");
  await getScopedDb(ctx).$transaction(async (tx) => {
    const { document, processing } = await loadVaultDocumentRow(tx, valid.documentId);
    const removed = await tx.processingDocumentTag.deleteMany({
      where: { processingDocumentId: processing.id, tagId: valid.tagId },
    });
    if (removed.count === 0) return;
    await tx.documentTag.update({
      where: { id: valid.tagId },
      data: { usageCount: { decrement: 1 } },
    });
    await recordVaultEvent(tx, ctx, { processingDocumentId: processing.id, companyId: document.companyId, eventType: "TAG_REMOVED" });
    await writeAudit(tx, ctx, {
      action: "DOCUMENT_TAG_REMOVED",
      resource: "vault",
      resourceId: document.id,
      summary: "Removed a tag from " + document.fileName,
    });
  });
}
