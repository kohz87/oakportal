// Moves a generated document to the recycle bin, unless an e-signing envelope, a service agreement or a task stage uses it. Audited; the reason is kept in the audit entry.
import { z } from "zod";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertPersonWrite } from "@/server/vault/assert-person-write";
import { cancelGeneratedDocumentFilings } from "@/server/sharepoint/filing/cancel-generated-document-filings";
import { loadDeleteBlockers } from "./load-delete-blockers";
import { loadLiveDocument } from "./load-live-document";
import { lockGeneratedDocument } from "./versions/lock-generated-document";

export const deleteDocumentSchema = z.object({
  documentId: z.string().trim().min(1).max(64),
  reason: z.string().trim().min(3, "Give a reason for deleting (at least 3 characters).").max(300),
});

// Soft-deletes a draft, finalised or archived document (the recycle bin restores it). A document an envelope or agreement uses is refused,
// and so is one in a draft envelope: the draft must be cleared first. The check runs again inside the transaction, with the change.
export async function deleteGeneratedDocument(ctx: Ctx, input: unknown): Promise<{ documentId: string }> {
  const { documentId, reason } = parseOrThrow(deleteDocumentSchema, input);
  await requirePermission(ctx, "generation", "delete");
  assertPersonWrite(ctx);
  const doc = await loadLiveDocument(ctx, documentId);
  await getScopedDb(ctx).$transaction(async (tx) => {
    // An envelope that is being given this document waits for the lock, or was given it before and shows below.
    await lockGeneratedDocument(tx, ctx.workspaceId, documentId);
    const blocker = (await loadDeleteBlockers(ctx, [documentId], tx)).get(documentId);
    if (blocker) throw new ConflictError(blocker.reason);
    const result = await tx.generatedDocument.updateMany({
      where: { id: documentId, deletedAt: null },
      data: { deletedAt: new Date() },
    });
    if (result.count !== 1) throw new ConflictError("This document was changed by someone else. Refresh and try again.");
    await cancelGeneratedDocumentFilings(tx, ctx.workspaceId, documentId);
    await writeAudit(tx, ctx, {
      action: "GENERATED_DOCUMENT_DELETED",
      resource: "generation",
      resourceId: documentId,
      summary: "Deleted " + doc.title + ": " + reason,
      before: { status: doc.status },
      after: { reason },
    });
  });
  return { documentId };
}
