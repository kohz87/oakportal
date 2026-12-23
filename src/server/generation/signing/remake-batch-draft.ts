import { z } from "zod";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { newId } from "@/lib/ids/new-id";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertOwnBatch } from "./assert-own-batch";
import { requireSendRights } from "./require-send-rights";

const inputSchema = z.object({ batchId: z.string().min(1).max(64), documentId: z.string().min(1).max(64) });

// An empty draft in the place of one of a batch that is in the recycle bin, or whose file is lost, to be made from the same answers. The old one stays where it is.
export async function remakeBatchDraft(ctx: Ctx, input: unknown): Promise<{ documentId: string }> {
  const { batchId, documentId } = parseOrThrow(inputSchema, input);
  await requireSendRights(ctx);
  await assertOwnBatch(ctx, batchId);
  return getScopedDb(ctx).$transaction(async (tx) => {
    const old = await tx.generatedDocument.findFirst({ where: { id: documentId } });
    if (!old) throw new NotFoundError("This document was deleted for good. Start again from Generate documents.");
    const { workspaceId, templateId, templateVersion, sharePointRelativeFolderPathSnapshot, companyId, title, createdById, useLetterhead } = old;
    const next = await tx.generatedDocument.create({ data: { id: newId(), workspaceId, templateId, templateVersion, sharePointRelativeFolderPathSnapshot, companyId, title, content: "", useLetterhead, status: "DRAFT", createdById } });
    // Pressed twice, the second finds the item with its new document.
    const moved = await tx.documentGenerationBatchItem.updateMany({ where: { batchId, generatedDocumentId: documentId }, data: { generatedDocumentId: next.id, status: "NOT_STARTED" } });
    if (moved.count !== 1) throw new ConflictError("This document was made anew already. Try again.");
    await writeAudit(tx, ctx, { action: "DOCUMENT_REPLACED", resource: "generation", resourceId: next.id, summary: "Started " + title + " anew, in place of one that was deleted or lost its file", before: { documentId } });
    return { documentId: next.id };
  });
}
