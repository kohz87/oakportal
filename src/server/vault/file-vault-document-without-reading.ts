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

// A person files a document that needs no financial reading (a resolution, a certificate): it leaves "Pending review" and shows
// as "Filed, not read". Only a pending document with no financial reading can be filed this way; one that was read is approved instead.
export async function fileVaultDocumentWithoutReading(ctx: Ctx, input: unknown): Promise<{ documentId: string }> {
  assertPersonWrite(ctx);
  const valid = parseOrThrow(fileWithoutReadingSchema, input);
  await requirePermission(ctx, "vault", "approve");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const { document, processing } = await loadVaultDocumentRow(tx, valid.documentId);
    if (processing.pipelineStatus === "FILED_NOT_READ") return { documentId: document.id };
    if (processing.pipelineStatus !== "EXTRACTION_DONE") throw new ConflictError("Only a document that is pending review can be filed without reading.");
    const reading = await tx.vaultFinancialExtraction.findFirst({ where: { documentId: document.id }, select: { id: true } });
    if (reading) throw new ConflictError("This document has a financial reading. Review and approve it instead.");
    // Conditional on the status we read, so two people filing at once leave one history event and one audit row.
    const moved = await tx.processingDocument.updateMany({ where: { id: processing.id, pipelineStatus: "EXTRACTION_DONE" }, data: { pipelineStatus: "FILED_NOT_READ" } });
    if (moved.count === 0) return { documentId: document.id };
    await recordVaultEvent(tx, ctx, {
      processingDocumentId: processing.id,
      companyId: document.companyId,
      eventType: "FILED_NOT_READ",
      fromState: "EXTRACTION_DONE",
      toState: "FILED_NOT_READ",
      reason: valid.reason ?? null,
    });
    await writeAudit(tx, ctx, {
      action: "DOCUMENT_FILED_NOT_READ",
      resource: "vault",
      resourceId: document.id,
      summary: "Filed " + document.fileName + " without reading",
    });
    return { documentId: document.id };
  });
}
