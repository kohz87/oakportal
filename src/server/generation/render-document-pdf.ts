import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { htmlToPdf } from "@/lib/pdf/html-to-pdf";
import { sanitizeFileName } from "@/lib/storage/sanitize-file-name";
import { storeFile } from "@/lib/storage/store-file";
import { loadLetterhead } from "./load-letterhead";
import { loadLetterheadChrome } from "./load-letterhead-chrome";
import { DEFAULT_PAGE_MARGINS, readPageMargins } from "./read-page-margins";

// Prints edited document HTML to a new stored PDF, with the template's page size and the letterhead when the document uses it.
export async function renderDocumentPdf(
  ctx: Ctx,
  doc: { title: string; templateId: string | null; useLetterhead: boolean },
  html: string,
): Promise<string> {
  const template = doc.templateId
    ? await getScopedDb(ctx).documentTemplate.findFirst({ where: { id: doc.templateId }, select: { pageSize: true } })
    : null;
  const letterhead = doc.useLetterhead ? await loadLetterhead(ctx) : null;
  const chrome = letterhead ? await loadLetterheadChrome(ctx, letterhead) : null;
  const bytes = await htmlToPdf({
    html,
    pageSize: template?.pageSize === "LETTER" ? "LETTER" : "A4",
    margins: letterhead ? readPageMargins(letterhead.pageMargins) : DEFAULT_PAGE_MARGINS,
    header: chrome?.header,
    footer: chrome?.footer,
  });
  const file = await storeFile(ctx, { name: sanitizeFileName(doc.title) + ".pdf", mimeType: "application/pdf", bytes });
  return file.id;
}
