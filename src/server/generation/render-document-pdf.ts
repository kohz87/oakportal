import type { DocumentPageSize } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import type { SignAnchor } from "@/lib/pdf/sign-anchor-schema";
import { sanitizeFileName } from "@/lib/storage/sanitize-file-name";
import { storeFile } from "@/lib/storage/store-file";
import { printDocumentPdf } from "./print-document-pdf";

// Prints edited document HTML to a new stored PDF, with its own page size and the letterhead when the document uses it. Who sets the document's
// pdfFileId to it stores where the signature blocks stand with it, and of a live document what it was printed with (storedSignAnchors).
export async function renderDocumentPdf(
  ctx: Ctx,
  doc: { title: string; templateId: string | null; pageSize: DocumentPageSize | null; useLetterhead: boolean },
  html: string,
): Promise<{ id: string; signAnchors: SignAnchor[]; letterhead: string }> {
  const { bytes, anchors, letterhead } = await printDocumentPdf(ctx, doc, html);
  const file = await storeFile(ctx, { name: sanitizeFileName(doc.title) + ".pdf", mimeType: "application/pdf", bytes });
  return { id: file.id, signAnchors: anchors, letterhead };
}
