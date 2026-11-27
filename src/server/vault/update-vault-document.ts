import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { assertPersonWrite } from "./assert-person-write";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, PermissionError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadVaultDocumentRow } from "./load-vault-document-row";
import { recordVaultEvent } from "./record-vault-event";
import { updateVaultSchema } from "./schemas";
import { assertVaultCompany } from "./assert-vault-company";
import { assertVaultContacts } from "./assert-vault-contacts";
import { restoreMaskedIdNumbers } from "./financial/restore-masked-id-numbers";
import { syncVaultContactLinks } from "./sync-vault-contact-links";

// Changes the fields sent (name, category, sub-category, company, contact links) of a live document; fields left out stay as they are.
export async function updateVaultDocument(ctx: Ctx, input: unknown): Promise<{ documentId: string }> {
  assertPersonWrite(ctx);
  const valid = parseOrThrow(updateVaultSchema, input);
  await requirePermission(ctx, "vault", "update");
  if (!ctx.userId) throw new PermissionError("Sign in to change a document.");
  const userId = ctx.userId;
  return getScopedDb(ctx).$transaction(async (tx) => {
    const { document, processing } = await loadVaultDocumentRow(tx, valid.documentId);
    if (document.deletedAt) throw new ConflictError("Restore this document before changing it.");
    const companyId = valid.companyId === undefined ? document.companyId : valid.companyId;
    if (companyId && companyId !== document.companyId) await assertVaultCompany(tx, companyId);
    const contactIds = valid.contactIds ? [...new Set(valid.contactIds)] : null;
    if (contactIds) await assertVaultContacts(tx, contactIds);
    const before = { fileName: document.fileName, category: document.category, subCategory: document.subCategory, companyId: document.companyId };
    const after = {
      // The screens show the name masked (S••••567A); a masked ID number in the submitted name is put back from the stored name.
      fileName: valid.name === undefined ? document.fileName : restoreMaskedIdNumbers(valid.name, document.fileName),
      category: valid.category === undefined ? document.category : valid.category,
      subCategory: valid.subCategory === undefined ? document.subCategory : valid.subCategory,
      companyId,
    };
    await tx.document.update({
      where: { id: document.id },
      data: { fileName: after.fileName, category: after.category, subCategory: after.subCategory, companyId },
    });
    if (contactIds) await syncVaultContactLinks(tx, { workspaceId: ctx.workspaceId, documentId: document.id, contactIds, createdById: userId });
    if (companyId !== document.companyId) {
      await recordVaultEvent(tx, ctx, {
        processingDocumentId: processing.id,
        companyId,
        eventType: "COMPANY_CHANGED",
        fromState: document.companyId,
        toState: companyId,
      });
    }
    await recordVaultEvent(tx, ctx, { processingDocumentId: processing.id, companyId, eventType: "UPDATED" });
    await writeAudit(tx, ctx, {
      action: "DOCUMENT_UPDATED",
      resource: "vault",
      resourceId: document.id,
      summary: "Updated " + after.fileName,
      before,
      after,
    });
    return { documentId: document.id };
  });
}
