import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { assertPersonWrite } from "./assert-person-write";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, PermissionError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadVaultDocumentRow } from "./load-vault-document-row";
import { recordVaultEvent } from "./record-vault-event";
import { duplicateDecisionSchema } from "./schemas";
import { duplicateStatusFor } from "./duplicate-status-for";

// Records what a person decided about a suspected duplicate; a document that is no longer suspected is a conflict. Nothing is deleted. Marking a new version points the
// document at the copy it replaces and raises its version number.
export async function decideVaultDuplicate(ctx: Ctx, input: unknown): Promise<{ status: string }> {
  assertPersonWrite(ctx);
  const valid = parseOrThrow(duplicateDecisionSchema, input);
  await requirePermission(ctx, "vault", "update");
  if (!ctx.userId) throw new PermissionError("Sign in to decide on a duplicate.");
  const userId = ctx.userId;
  return getScopedDb(ctx).$transaction(async (tx) => {
    const { document, processing } = await loadVaultDocumentRow(tx, valid.documentId);
    if (processing.duplicateStatus !== "SUSPECTED") throw new ConflictError("This document is no longer a suspected duplicate.");
    if (!processing.duplicateOfId) throw new ConflictError("This document has no suspected duplicate.");
    const suspect = await tx.processingDocument.findFirst({
      where: { id: processing.duplicateOfId },
      select: { id: true, documentId: true },
    });
    if (!suspect) throw new NotFoundError("The suspected copy was not found.");
    const status = duplicateStatusFor(valid.decision);
    await tx.duplicateDecision.create({
      data: {
        workspaceId: ctx.workspaceId,
        processingDocumentId: processing.id,
        suspectedOfId: suspect.id,
        decision: valid.decision,
        reason: valid.reason ?? null,
        decidedById: userId,
      },
    });
    if (valid.decision === "MARK_AS_NEW_VERSION") {
      const previous = await tx.document.findFirst({ where: { id: suspect.documentId }, select: { id: true, version: true } });
      if (previous) {
        await tx.document.update({ where: { id: previous.id }, data: { isLatest: false } });
        await tx.document.update({
          where: { id: document.id },
          data: { previousVersionId: previous.id, version: previous.version + 1 },
        });
      }
    }
    const decided = await tx.processingDocument.updateMany({
      where: { id: processing.id, duplicateStatus: "SUSPECTED" },
      data: { duplicateStatus: status },
    });
    if (decided.count === 0) throw new ConflictError("This document is no longer a suspected duplicate.");
    await recordVaultEvent(tx, ctx, {
      processingDocumentId: processing.id,
      companyId: document.companyId,
      eventType: "DUPLICATE_DECIDED",
      fromState: processing.duplicateStatus,
      toState: status,
      reason: valid.decision,
    });
    await writeAudit(tx, ctx, {
      action: "DOCUMENT_DUPLICATE_DECIDED",
      resource: "vault",
      resourceId: document.id,
      summary: valid.decision.replace(/_/g, " ").toLowerCase() + " for " + document.fileName,
    });
    return { status };
  });
}
