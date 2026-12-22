import type { DocumentPageSize } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import type { SignAnchor } from "@/lib/pdf/sign-anchor-schema";
import { readStoredFile } from "@/lib/storage/read-file";
import { sanitizeFileName } from "@/lib/storage/sanitize-file-name";
import { storeFile } from "@/lib/storage/store-file";
import { isBlankHtml } from "@/lib/templates/is-blank-html";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { findPdfFileId } from "./find-pdf-file-id";
import { renderDocumentPdf } from "./render-document-pdf";

// The stored file to keep for the document: a copy of its filed vault PDF, or a fresh print of its HTML, with the
// places of its signature blocks (not known for a copy).
export async function makeStoredPdf(
  ctx: Ctx,
  doc: { id: string; title: string; status: string; pdfFileId: string | null; metadata: unknown; templateId: string | null; pageSize: DocumentPageSize | null; useLetterhead: boolean; content: string; contentJson: unknown },
): Promise<{ id: string; storageKey: string; signAnchors: SignAnchor[] }> {
  const vaultFileId = await findPdfFileId(ctx, doc, null);
  if (vaultFileId) {
    const { file, bytes } = await readStoredFile(ctx, vaultFileId);
    if (file.mimeType === "application/pdf") {
      const copy = await storeFile(ctx, { name: sanitizeFileName(doc.title) + ".pdf", mimeType: "application/pdf", bytes });
      return { id: copy.id, storageKey: copy.storageKey, signAnchors: [] };
    }
  }
  if (isOakDocTemplate(doc.contentJson)) {
    throw new ConflictError("This Word document has no PDF. Open it in Generated documents, unlock it, make its PDF and finalise it again.");
  }
  if (isBlankHtml(doc.content)) throw new ConflictError("This document is empty, so there is nothing to sign.");
  const { id: printedId, signAnchors } = await renderDocumentPdf(ctx, doc, doc.content);
  const printed = await getScopedDb(ctx).storedFile.findFirst({ where: { id: printedId }, select: { id: true, storageKey: true } });
  if (!printed) throw new NotFoundError("The PDF was made but could not be found. Try again.");
  return { ...printed, signAnchors };
}
