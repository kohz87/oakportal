import type { Ctx } from "@/lib/ctx/types";
import { ConflictError, PermissionError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { readStoredFile } from "@/lib/storage/read-file";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { PDF_UNAVAILABLE_NOTE } from "@/lib/templates/word-template-notes";
import { sanitizeFileName } from "@/lib/storage/sanitize-file-name";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { discardOrphanVaultDocument } from "@/server/vault/discard-orphan-vault-document";
import { uploadVaultDocument } from "@/server/vault/upload-vault-document";
import { planGeneratedDocumentFiling } from "@/server/sharepoint/filing/plan-generated-document-filing";
import { assertNoDeadRefs } from "./assert-no-dead-refs";
import { assertNoMissingPlaceholders } from "./assert-no-missing-placeholders";
import { assertIdsInFull } from "./live/assert-ids-in-full";
import { loadLiveDocument } from "./load-live-document";
import { lockFinalisedDocument } from "./lock-finalised-document";
import { documentRefSchema } from "./schemas";
import { assertPersonWrite } from "@/server/vault/assert-person-write";

export interface FinaliseOptions {
  /** False when the document is finalised only to be sent for signing: its signed copy is filed at completion, so the unsigned PDF is not queued. Default true. */
  queueSharePointFiling?: boolean;
}

// Locks the document and files a copy of its PDF in the company's vault (source GENERATED), and queues its filing in SharePoint when that is on
// (unless the caller says it is finalised only to go for signing).
export async function finaliseGeneratedDocument(ctx: Ctx, input: unknown, options: FinaliseOptions = {}) {
  const { documentId } = parseOrThrow(documentRefSchema, input);
  await requirePermission(ctx, "generation", "update");
  assertPersonWrite(ctx);
  const userId = ctx.userId;
  if (!userId) throw new PermissionError("Sign in to finalise a document.");
  const doc = await loadLiveDocument(ctx, documentId);
  if (doc.status !== "DRAFT") throw new ConflictError("Only a draft can be finalised.");
  if (!doc.pdfFileId) {
    throw new ConflictError(isOakDocTemplate(doc.contentJson) ? PDF_UNAVAILABLE_NOTE + ". Finalising needs a PDF." : "Generate the PDF before finalising.");
  }
  await assertNoMissingPlaceholders(ctx, doc);
  assertNoDeadRefs(doc);
  await assertIdsInFull(ctx, doc);
  const { bytes } = await readStoredFile(ctx, doc.pdfFileId);
  const vault = await uploadVaultDocument(ctx, {
    file: { name: sanitizeFileName(doc.title) + ".pdf", type: "application/pdf", bytes },
    companyId: doc.companyId,
    source: "GENERATED",
  });
  const metadata = doc.metadata && typeof doc.metadata === "object" ? (doc.metadata as Record<string, unknown>) : {};
  const now = new Date();
  const filing = options.queueSharePointFiling === false ? null : await planGeneratedDocumentFiling(
    ctx,
    { id: doc.id, revision: doc.revision, companyId: doc.companyId, title: doc.title, pdfFileId: doc.pdfFileId, routeSnapshot: doc.sharePointRelativeFolderPathSnapshot, templateId: doc.templateId, templateVersion: doc.templateVersion },
    bytes,
    now,
  );
  try {
    await lockFinalisedDocument(ctx, { documentId, revision: doc.revision, userId, now, title: doc.title, metadata, vaultDocumentId: vault.documentId, pdf: bytes, filing });
  } catch (err) {
    // The lock did not take (someone else changed the document), so the copy just filed must not stay in the vault.
    await discardOrphanVaultDocument(ctx, vault.documentId, "Finalise did not complete");
    throw err;
  }
  return { documentId, vaultDocumentId: vault.documentId };
}
