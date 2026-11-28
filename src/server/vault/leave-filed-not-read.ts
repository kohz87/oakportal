import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { recordVaultEvent } from "./record-vault-event";

// A financial reading now exists for a document that was filed without reading: it goes back to Pending review, the status every
// document with a reading has until it is approved. Call inside the transaction that saved the reading. Other statuses are left alone.
export async function leaveFiledNotRead(tx: ScopedTx, ctx: Ctx, documentId: string): Promise<void> {
  const processing = await tx.processingDocument.findFirst({ where: { documentId }, select: { id: true, pipelineStatus: true } });
  if (!processing || processing.pipelineStatus !== "FILED_NOT_READ") return;
  const moved = await tx.processingDocument.updateMany({ where: { id: processing.id, pipelineStatus: "FILED_NOT_READ" }, data: { pipelineStatus: "EXTRACTION_DONE" } });
  if (moved.count === 0) return;
  const document = await tx.document.findFirst({ where: { id: documentId }, select: { companyId: true } });
  await recordVaultEvent(tx, ctx, {
    processingDocumentId: processing.id,
    companyId: document?.companyId ?? null,
    eventType: "MOVED_BACK_TO_REVIEW",
    fromState: "FILED_NOT_READ",
    toState: "EXTRACTION_DONE",
    reason: "A financial reading was saved",
  });
}
