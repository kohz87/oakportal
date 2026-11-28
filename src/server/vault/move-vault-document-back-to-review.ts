import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertPersonWrite } from "./assert-person-write";
import { loadVaultDocumentRow } from "./load-vault-document-row";
import { recordVaultEvent } from "./record-vault-event";
import { fileWithoutReadingSchema } from "./schemas";

// Undoes "File without reading": a Filed, not read document goes back to Pending review (the status filing needs, EXTRACTION_DONE).
export async function moveVaultDocumentBackToReview(ctx: Ctx, input: unknown): Promise<{ documentId: string }> {
  assertPersonWrite(ctx);
  const valid = parseOrThrow(fileWithoutReadingSchema, input);
  await requirePermission(ctx, "vault", "approve");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const { document, processing } = await loadVaultDocumentRow(tx, valid.documentId);
    if (processing.pipelineStatus === "EXTRACTION_DONE") return { documentId: document.id };
    if (processing.pipelineStatus !== "FILED_NOT_READ") throw new ConflictError("Only a document filed without reading can be moved back to review.");
    // Conditional on the status we read, so two people moving it back at once leave one history event and one audit row.
    const moved = await tx.processingDocument.updateMany({ where: { id: processing.id, pipelineStatus: "FILED_NOT_READ" }, data: { pipelineStatus: "EXTRACTION_DONE" } });
    if (moved.count === 0) return { documentId: document.id };
    await recordVaultEvent(tx, ctx, {
      processingDocumentId: processing.id,
      companyId: document.companyId,
      eventType: "MOVED_BACK_TO_REVIEW",
      fromState: "FILED_NOT_READ",
      toState: "EXTRACTION_DONE",
      reason: valid.reason ?? null,
    });
    await writeAudit(tx, ctx, {
      action: "DOCUMENT_MOVED_BACK_TO_REVIEW",
      resource: "vault",
      resourceId: document.id,
      summary: "Moved " + document.fileName + " back to review",
    });
    return { documentId: document.id };
  });
}
