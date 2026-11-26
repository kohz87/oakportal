import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { assertPersonWrite } from "./assert-person-write";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, PermissionError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadVaultDocumentRow } from "./load-vault-document-row";
import { recordVaultEvent } from "./record-vault-event";
import { linkDocumentSchema } from "./schemas";

// Links two live vault documents (for example a purchase order to its invoice). The link is recorded once per type.
export async function linkVaultDocument(ctx: Ctx, input: unknown): Promise<{ linkId: string }> {
  assertPersonWrite(ctx);
  const valid = parseOrThrow(linkDocumentSchema, input);
  await requirePermission(ctx, "vault", "update");
  if (!ctx.userId) throw new PermissionError("Sign in to link documents.");
  const userId = ctx.userId;
  if (valid.documentId === valid.targetDocumentId) {
    throw new ValidationError("Choose a different document to link.", { targetDocumentId: ["A document cannot link to itself."] });
  }
  return getScopedDb(ctx).$transaction(async (tx) => {
    const source = await loadVaultDocumentRow(tx, valid.documentId);
    const target = await loadVaultDocumentRow(tx, valid.targetDocumentId);
    const existing = await tx.documentLink.findFirst({
      where: {
        sourceDocumentId: source.processing.id,
        targetDocumentId: target.processing.id,
        linkType: valid.linkType,
      },
      select: { id: true },
    });
    if (existing) throw new ConflictError("These documents are already linked this way.");
    const link = await tx.documentLink.create({
      data: {
        workspaceId: ctx.workspaceId,
        sourceDocumentId: source.processing.id,
        targetDocumentId: target.processing.id,
        linkType: valid.linkType,
        notes: valid.notes ?? null,
        linkedById: userId,
      },
      select: { id: true },
    });
    await recordVaultEvent(tx, ctx, {
      processingDocumentId: source.processing.id,
      companyId: source.document.companyId,
      eventType: "LINKED",
      reason: valid.linkType,
    });
    await writeAudit(tx, ctx, {
      action: "DOCUMENT_LINKED",
      resource: "vault",
      resourceId: source.document.id,
      summary: "Linked " + source.document.fileName + " to " + target.document.fileName,
    });
    return { linkId: link.id };
  });
}
