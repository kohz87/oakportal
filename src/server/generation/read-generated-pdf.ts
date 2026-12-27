import type { Ctx } from "@/lib/ctx/types";
import { NotFoundError } from "@/lib/errors";
import { isBlankHtml } from "@/lib/templates/is-blank-html";
import { requirePermission } from "@/lib/permissions/require-permission";
import { readStoredFile } from "@/lib/storage/read-file";
import { sanitizeFileName } from "@/lib/storage/sanitize-file-name";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { findPdfFileId } from "./find-pdf-file-id";
import { findSignedEnvelope } from "./find-signed-envelope";
import { loadLiveDocument } from "./load-live-document";
import { printOpenedDraft } from "./live/print-opened-draft";
import { printDocumentPdf } from "./print-document-pdf";
import { documentRefSchema } from "./schemas";

// The PDF of a generated document, for the preview and the download route. A draft that opens otherwise than it was printed last is printed as it opens. Else it is the signed copy once signed, else the
// stored PDF, else the vault copy; when none was ever stored the text is printed on the spot (nothing is saved, so viewing never changes the record).
export async function readGeneratedPdf(ctx: Ctx, input: unknown): Promise<{ name: string; bytes: Uint8Array }> {
  const { documentId } = parseOrThrow(documentRefSchema, input);
  await requirePermission(ctx, "generation", "read");
  const doc = await loadLiveDocument(ctx, documentId);
  const opened = await printOpenedDraft(ctx, doc, async (html) => (await printDocumentPdf(ctx, doc, html)).bytes);
  if (opened) return { name: sanitizeFileName(doc.title) + ".pdf", bytes: opened };
  const fileId = await findPdfFileId(ctx, doc, await findSignedEnvelope(ctx, doc));
  if (fileId) {
    const { file, bytes } = await readStoredFile(ctx, fileId);
    return { name: file.name, bytes };
  }
  if (isBlankHtml(doc.content)) throw new NotFoundError("This document has no PDF yet.");
  return { name: sanitizeFileName(doc.title) + ".pdf", bytes: (await printDocumentPdf(ctx, doc, doc.content)).bytes };
}
