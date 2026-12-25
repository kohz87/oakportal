// Saves a Word document edited in the app: the new Word file is kept, and its PDF is printed again (when LibreOffice can make one). Both the
// Word file and the PDF are then the edit. Fields filled in by the edit stop blocking finalise. Drafts only, with the same revision check as the
// HTML editor. The version it replaces keeps its files, so nothing is removed.
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, ValidationError } from "@/lib/errors";
import { convertDocxToPdf } from "@/lib/pdf/convert-docx-to-pdf";
import { requirePermission } from "@/lib/permissions/require-permission";
import { openDocxZip } from "@/lib/templates/oak-doc/open-docx-zip";
import { refuseEmbeddedPages } from "@/lib/templates/oak-doc/refuse-embedded-pages";
import { sanitizeFileName } from "@/lib/storage/sanitize-file-name";
import { storeFile } from "@/lib/storage/store-file";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertPersonWrite } from "@/server/vault/assert-person-write";
import { assertDraftDocument } from "./assert-draft-document";
import { discardReplacedDocx } from "./discard-replaced-docx";
import { DOCX_MIME_TYPE } from "./read-generated-docx";
import { editedWordContentJson } from "./edited-word-content-json";
import { isWordDocument } from "./is-word-document";
import { loadLiveDocument } from "./load-live-document";
import { refreshMissingPlaceholders } from "./refresh-missing-placeholders";
import { rescanWordMissing } from "./rescan-word-missing";
import { keepDocumentVersion } from "./versions/keep-document-version";
import { startDocumentChange } from "./versions/start-document-change";

export const MAX_WORD_BYTES = 20 * 1024 * 1024;

const saveSchema = z.object({
  documentId: z.string().trim().min(1).max(64),
  revision: z.number().int().min(0),
  bytes: z.instanceof(Uint8Array).refine((bytes) => bytes.byteLength > 0 && bytes.byteLength <= MAX_WORD_BYTES, {
    message: "That file is too large. A Word file can be 20 MB at most.",
  }),
});

const CHANGED = "This document was changed by someone else. Reload it and edit again.";

export async function saveWordDocumentContent(
  ctx: Ctx,
  input: unknown,
): Promise<{ documentId: string; revision: number; hasPdf: boolean }> {
  const { documentId, revision, bytes } = parseOrThrow(saveSchema, input);
  await requirePermission(ctx, "generation", "update");
  assertPersonWrite(ctx);
  const doc = await loadLiveDocument(ctx, documentId);
  assertDraftDocument(doc);
  if (!isWordDocument(doc)) throw new ValidationError("This document is not a Word document.");
  if (doc.revision !== revision) throw new ConflictError(CHANGED);
  // openDocxZip refuses a file that is not a zip; a zip without the main part is not a Word document either.
  const zip = await openDocxZip(bytes);
  if (!zip.file("word/document.xml")) throw new ValidationError("That is not a Word document.");
  await refuseEmbeddedPages(zip);
  const unfilled = await rescanWordMissing(ctx, doc, bytes);
  const pdf = await convertDocxToPdf(bytes);
  const pdfBytes = pdf.kind === "pdf" ? pdf.bytes : null;
  const name = sanitizeFileName(doc.title);
  const docxFile = await storeFile(ctx, { name: name + ".docx", mimeType: DOCX_MIME_TYPE, bytes });
  const pdfFile = pdfBytes ? await storeFile(ctx, { name: name + ".pdf", mimeType: "application/pdf", bytes: pdfBytes }) : null;
  try {
    await getScopedDb(ctx).$transaction(async (tx) => {
      await startDocumentChange(tx, ctx, documentId);
      const result = await tx.generatedDocument.updateMany({
        where: { id: documentId, status: "DRAFT", deletedAt: null, revision },
        data: {
          docxFileId: docxFile.id,
          pdfFileId: pdfFile?.id ?? null,
          signAnchors: Prisma.DbNull,
          content: "",
          contentJson: editedWordContentJson(doc.contentJson) as Prisma.InputJsonObject,
          revision: { increment: 1 },
        },
      });
      if (result.count !== 1) throw new ConflictError(CHANGED);
      if (unfilled) await refreshMissingPlaceholders(tx, documentId, unfilled.missing, { placeholderText: unfilled.placeholderText });
      await keepDocumentVersion(tx, ctx, { documentId, reason: "saved" });
      await writeAudit(tx, ctx, {
        action: "DOCUMENT_CONTENT_EDITED",
        resource: "generation",
        resourceId: documentId,
        summary: "Edited the Word file of " + doc.title,
        before: { revision },
        after: { revision: revision + 1 },
      });
    });
  } catch (err) {
    await discardReplacedDocx(ctx, docxFile.id);
    await discardReplacedDocx(ctx, pdfFile?.id ?? null);
    throw err;
  }
  return { documentId, revision: revision + 1, hasPdf: pdfFile !== null };
}
