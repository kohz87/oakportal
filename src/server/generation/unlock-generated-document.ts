import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { cancelGeneratedDocumentFilings } from "@/server/sharepoint/filing/cancel-generated-document-filings";
import { assertNotOutForSigning } from "./assert-not-out-for-signing";
import { loadLiveDocument } from "./load-live-document";
import { unlockDocumentSchema } from "./schemas";
import { lockGeneratedDocument } from "./versions/lock-generated-document";
import { assertPersonWrite } from "@/server/vault/assert-person-write";

// Puts a finalised document back to draft. The reason is required and goes into the audit entry.
// The copy already filed in the vault stays where it is. A SharePoint filing not yet done is closed as not needed; one already done stays.
export async function unlockGeneratedDocument(ctx: Ctx, input: unknown) {
  const { documentId, reason } = parseOrThrow(unlockDocumentSchema, input);
  await requirePermission(ctx, "generation", "update");
  assertPersonWrite(ctx);
  const doc = await loadLiveDocument(ctx, documentId);
  if (doc.status !== "FINALIZED") throw new ConflictError("Only a finalised document can be unlocked.");
  return getScopedDb(ctx).$transaction(async (tx) => {
    // The lock is what a send waits for, so the check below holds until this is done.
    await lockGeneratedDocument(tx, ctx.workspaceId, documentId);
    await assertNotOutForSigning(ctx, documentId, { client: tx });
    const result = await tx.generatedDocument.updateMany({
      where: { id: documentId, status: "FINALIZED" },
      data: { status: "DRAFT", unfinalizedAt: new Date(), revision: { increment: 1 } },
    });
    if (result.count !== 1) throw new ConflictError("This document was changed by someone else. Refresh and try again.");
    const dropped = await cancelGeneratedDocumentFilings(tx, ctx.workspaceId, documentId);
    await writeAudit(tx, ctx, {
      action: "DOCUMENT_UNLOCKED",
      resource: "generation",
      resourceId: documentId,
      summary: "Unlocked " + doc.title + ": " + reason + (dropped > 0 ? " (its waiting SharePoint filing was dropped)" : ""),
      before: { status: "FINALIZED" },
      after: { status: "DRAFT", reason, ...(dropped > 0 ? { sharePointFilingsDropped: dropped } : {}) },
    });
    return { documentId };
  });
}

