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
import { assertNoMissingPlaceholders } from "./assert-no-missing-placeholders";
import { loadLiveDocument } from "./load-live-document";
import { lockFinalisedDocument } from "./lock-finalised-document";
import { documentRefSchema } from "./schemas";
import { assertPersonWrite } from "@/server/vault/assert-person-write";

// Locks the document and files a copy of its PDF in the company's vault (source GENERATED).
export async function finaliseGeneratedDocument(ctx: Ctx, input: unknown) {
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
  await assertNoMissingPlaceholders(ctx, documentId);
  const { bytes } = await readStoredFile(ctx, doc.pdfFileId);
  const vault = await uploadVaultDocument(ctx, {
    file: { name: sanitizeFileName(doc.title) + ".pdf", type: "application/pdf", bytes },
    companyId: doc.companyId,
    source: "GENERATED",
  });
  const metadata = doc.metadata && typeof doc.metadata === "object" ? (doc.metadata as Record<string, unknown>) : {};
  const now = new Date();
  try {
    await lockFinalisedDocument(ctx, { documentId, userId, now, title: doc.title, metadata, vaultDocumentId: vault.documentId });
  } catch (err) {
    // The lock did not take (someone else changed the document), so the copy just filed must not stay in the vault.
    await discardOrphanVaultDocument(ctx, vault.documentId, "Finalise did not complete");
    throw err;
  }
  return { documentId, vaultDocumentId: vault.documentId };
}
