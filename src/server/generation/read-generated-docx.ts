import { noneIfMissing } from "@/lib/storage/none-if-missing";
import { writeAudit } from "@/lib/audit/write-audit";
import { NotFoundError } from "@/lib/errors";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { readStoredFile } from "@/lib/storage/read-file";
import { sanitizeFileName } from "@/lib/storage/sanitize-file-name";
import { storeFile } from "@/lib/storage/store-file";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadLiveDocument } from "./load-live-document";
import { isImportedWordDocument } from "./is-imported-word-document";
import { readImportedWordFile } from "./read-imported-word-file";

const IMPORTED_WORD_MISSING = "The Word file for this document is missing. An administrator can restore Word files in Setup › Backup.";
import { printOpenedDraft } from "./live/print-opened-draft";
import { renderDocumentDocx } from "./render-document-docx";
import { documentRefSchema } from "./schemas";

export const DOCX_MIME_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

// The Word file of a generated document, for the download route. It is built and stored the first time it is
// asked for (and again after the text is edited, which clears it); later downloads serve the stored file.
// Every download writes an audit entry.
export async function readGeneratedDocx(ctx: Ctx, input: unknown): Promise<{ name: string; bytes: Uint8Array }> {
  const { documentId } = parseOrThrow(documentRefSchema, input);
  await requirePermission(ctx, "generation", "read");
  const doc = await loadLiveDocument(ctx, documentId);
  // An imported Oakcloud document's Word file is the document: served when it is the recorded file, ahead of anything saved since, and
  // never rebuilt from text. Missing or not the recorded file is a refusal that points to the restore.
  let imported = false;
  // A draft that opens otherwise than it was printed last is made as it opens, and that file is not kept.
  const opened = await printOpenedDraft(ctx, doc, (html) => renderDocumentDocx(ctx, { ...doc, content: html }));
  let stored: { name: string; bytes: Uint8Array } | null = null;
  if (opened) {
    stored = { name: sanitizeFileName(doc.title) + ".docx", bytes: opened };
  } else if (isImportedWordDocument(doc)) {
    const importedBytes = await readImportedWordFile(doc);
    if (!importedBytes) throw new NotFoundError(IMPORTED_WORD_MISSING);
    stored = { name: sanitizeFileName(doc.title) + ".docx", bytes: importedBytes };
    imported = true;
  } else if (doc.docxFileId) {
    stored = await readStoredFile(ctx, doc.docxFileId).then(
      ({ file, bytes }) => ({ name: file.name, bytes }),
      noneIfMissing,
    );
  }
  let result = stored;
  let fileId = opened ? null : doc.docxFileId;
  if (!result && isOakDocTemplate(doc.contentJson)) {
    // The Word file is the document: it is never rebuilt from text.
    throw new NotFoundError("The Word file for this document is missing. Generate the document again from Generate documents.");
  }
  if (!result) {
    const bytes = await renderDocumentDocx(ctx, doc);
    const file = await storeFile(ctx, { name: sanitizeFileName(doc.title) + ".docx", mimeType: DOCX_MIME_TYPE, bytes });
    result = { name: file.name, bytes };
    fileId = file.id;
  }
  const created = stored === null;
  await getScopedDb(ctx).$transaction(async (tx) => {
    if (created) {
      // Only if the text has not changed meanwhile; otherwise the file is served but not kept for later.
      await tx.generatedDocument.updateMany({
        where: { id: documentId, revision: doc.revision, deletedAt: null },
        // Keeping the Word file is housekeeping, not an edit: the "Updated" time stays as it was.
        data: { docxFileId: fileId, updatedAt: doc.updatedAt },
      });
    }
    await writeAudit(tx, ctx, {
      action: "DOCUMENT_DOCX_DOWNLOADED",
      resource: "generation",
      resourceId: documentId,
      summary: "Downloaded the Word file of " + doc.title,
      after: { fileId, created, ...(imported ? { source: "imported" } : {}) },
    });
  });
  return result;
}
