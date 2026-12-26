import type { Ctx } from "@/lib/ctx/types";
import { isRecord } from "@/lib/db/is-record";
import { getScopedDb } from "@/lib/db/scoped";
import { signingBatchId } from "../signing/signing-batch-id";

// The first document made from a saved draft that is not there any more, so that its address still leads to the documents; null when none is known. The batch is named where the draft was taken away for it
// (claim-wizard-draft.ts); before 26 December 2026 only its id told, for a batch named after its draft.
export async function findMadeFromDraft(ctx: Ctx, draftId: string): Promise<string | null> {
  const db = getScopedDb(ctx);
  const told = await db.auditLog.findFirst({ where: { action: "WIZARD_DRAFT_COMPLETED", resource: "generation", resourceId: draftId }, orderBy: { at: "desc" }, select: { after: true } });
  const batchId = isRecord(told?.after) && typeof told.after.batchId === "string" ? told.after.batchId : signingBatchId(ctx, "draft-" + draftId);
  const item = await db.documentGenerationBatchItem.findFirst({
    where: { batchId, batch: { createdById: ctx.userId ?? "", deletedAt: null }, generatedDocument: { deletedAt: null } },
    orderBy: { createdAt: "asc" },
    select: { generatedDocumentId: true },
  });
  return item?.generatedDocumentId ?? null;
}
