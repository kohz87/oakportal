import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { assertPersonWrite } from "./assert-person-write";
import { getScopedDb } from "@/lib/db/scoped";
import { PermissionError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadVaultDocumentRow } from "./load-vault-document-row";
import { recordVaultEvent } from "./record-vault-event";
import { addTagSchema } from "./schemas";

// Adds a tag to a document. The tag is found by name within the document's company (or the workspace when the
// document has no company) and created when it does not exist yet. Adding a tag twice does nothing.
export async function addVaultTag(ctx: Ctx, input: unknown): Promise<{ tagId: string }> {
  assertPersonWrite(ctx);
  const valid = parseOrThrow(addTagSchema, input);
  await requirePermission(ctx, "vault", "update");
  if (!ctx.userId) throw new PermissionError("Sign in to tag a document.");
  const userId = ctx.userId;
  const name = valid.name.replace(/\s+/g, " ");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const { document, processing } = await loadVaultDocumentRow(tx, valid.documentId);
    // Tag names are unique per company (or per workspace) through partial indexes. Serialise same-name adds so the
    // find-or-create below never loses a race (a failed insert would abort the whole transaction).
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${ctx.workspaceId + ":" + (document.companyId ?? "") + ":" + name}))`;
    let tag = await tx.documentTag.findFirst({
      where: { name, companyId: document.companyId, deletedAt: null },
      select: { id: true },
    });
    if (!tag) {
      tag = await tx.documentTag.create({
        data: { workspaceId: ctx.workspaceId, companyId: document.companyId, name, createdById: userId },
        select: { id: true },
      });
    }
    const already = await tx.processingDocumentTag.findFirst({
      where: { processingDocumentId: processing.id, tagId: tag.id },
      select: { id: true },
    });
    if (already) return { tagId: tag.id };
    await tx.processingDocumentTag.create({
      data: { workspaceId: ctx.workspaceId, processingDocumentId: processing.id, tagId: tag.id, addedById: userId },
    });
    await tx.documentTag.update({ where: { id: tag.id }, data: { usageCount: { increment: 1 }, lastUsedAt: new Date() } });
    await recordVaultEvent(tx, ctx, {
      processingDocumentId: processing.id,
      companyId: document.companyId,
      eventType: "TAG_ADDED",
      reason: name,
    });
    await writeAudit(tx, ctx, {
      action: "DOCUMENT_TAG_ADDED",
      resource: "vault",
      resourceId: document.id,
      summary: "Tagged " + document.fileName + " with " + name,
    });
    return { tagId: tag.id };
  });
}
