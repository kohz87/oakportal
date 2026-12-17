import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { maskKnownIdNumbers } from "@/lib/crypto/id-number/mask-known-id-numbers";
import { loadKnownIdEnds } from "./load-known-id-ends";
import type { UploadSource } from "@/generated/prisma/client";
import type { VaultUploadSource } from "./vault-constants";
import { recordVaultEvent } from "./record-vault-event";
import type { CreateVaultRowsInput } from "./vault-types";

export const UPLOAD_SOURCE_BY_VAULT_SOURCE: Record<VaultUploadSource, UploadSource> = {
  STAFF: "WEB",
  CLIENT_REQUEST: "CLIENT_PORTAL",
  GENERATED: "API",
};

// Writes the Document, its ProcessingDocument, pages, contact link, history and audit in one transaction. Returns the
// new document id. It never touches a request item: clientUploadForItem owns marking an item received.
export async function createVaultRows(ctx: Ctx, input: CreateVaultRowsInput): Promise<string> {
  const { workspaceId, userId } = ctx;
  const failed = input.set.failure !== null;
  // A generated document prints ID numbers in full; the page text kept for reading and search masks them.
  const masked = input.source === "GENERATED";
  const known = masked ? await loadKnownIdEnds(ctx, input.links.companyId) : [];
  return getScopedDb(ctx).$transaction(async (tx) => {
    const doc = await tx.document.create({
      data: {
        workspaceId,
        companyId: input.links.companyId,
        fileId: input.fileId,
        documentType: input.kind,
        category: input.category,
        fileName: input.fileName,
        originalFileName: input.fileName,
        uploadedById: userId,
        uploadedByName: ctx.actorName ?? null,
      },
    });
    const processing = await tx.processingDocument.create({
      data: {
        workspaceId,
        documentId: doc.id,
        pageCount: input.set.pageCount,
        fileHash: input.fileHash,
        isEncryptedPdf: input.set.isEncryptedPdf,
        isPasswordProtected: input.set.isEncryptedPdf,
        contentTypeDetected: input.mimeType,
        pipelineStatus: failed ? "FAILED_PERMANENT" : "EXTRACTION_DONE",
        lastError: failed ? { message: input.set.failure } : undefined,
        errorCount: failed ? 1 : 0,
        firstErrorAt: failed ? new Date() : null,
        canRetry: !failed,
        duplicateStatus: input.duplicateOf ? "SUSPECTED" : "NONE",
        duplicateOfId: input.duplicateOf?.processingDocumentId ?? null,
        duplicateScore: input.duplicateOf ? 1 : null,
        duplicateReason: input.duplicateOf ? "Same file bytes as an existing document" : null,
        uploadSource: input.uploadSource,
      },
    });
    if (input.set.pages.length > 0) {
      await tx.documentPage.createMany({
        data: input.set.pages.map((page) => ({ ...page, ...(masked && typeof page.text === "string" ? { text: maskKnownIdNumbers(maskIdText(page.text), known) } : {}), workspaceId, processingDocumentId: processing.id })),
      });
    }
    if (input.links.contactId && userId) {
      await tx.documentContactLink.create({
        data: { workspaceId, documentId: doc.id, contactId: input.links.contactId, createdById: userId },
      });
    }
    await recordVaultEvent(tx, ctx, {
      processingDocumentId: processing.id,
      companyId: input.links.companyId,
      eventType: "UPLOADED",
      toState: processing.pipelineStatus,
      reason: input.source,
    });
    if (input.duplicateOf) {
      await recordVaultEvent(tx, ctx, {
        processingDocumentId: processing.id,
        companyId: input.links.companyId,
        eventType: "DUPLICATE_SUSPECTED",
        reason: "Same file bytes as " + input.duplicateOf.documentId,
      });
    }
    await writeAudit(tx, ctx, {
      action: "DOCUMENT_UPLOADED",
      resource: "vault",
      resourceId: doc.id,
      summary: "Uploaded " + input.fileName,
      after: { fileName: input.fileName, kind: input.kind, source: input.source, companyId: input.links.companyId },
    });
    return doc.id;
  });
}
