import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { htmlToPdf } from "@/lib/pdf/html-to-pdf";
import { loadLetterhead } from "./load-letterhead";
import { loadLetterheadChrome } from "./load-letterhead-chrome";
import { DEFAULT_PAGE_MARGINS, readPageMargins } from "./read-page-margins";

// Prints document HTML to PDF bytes with the template's page size and the letterhead when the document uses it. Stores nothing.
export async function printDocumentPdf(
  ctx: Ctx,
  doc: { templateId: string | null; useLetterhead: boolean },
  html: string,
): Promise<Uint8Array> {
  const template = doc.templateId
    ? await getScopedDb(ctx).documentTemplate.findFirst({ where: { id: doc.templateId }, select: { pageSize: true } })
    : null;
  const letterhead = doc.useLetterhead ? await loadLetterhead(ctx) : null;
  const chrome = letterhead ? await loadLetterheadChrome(ctx, letterhead) : null;
  return htmlToPdf({
    html,
    pageSize: template?.pageSize === "LETTER" ? "LETTER" : "A4",
    margins: letterhead ? readPageMargins(letterhead.pageMargins) : DEFAULT_PAGE_MARGINS,
    header: chrome?.header,
    footer: chrome?.footer,
  });
}
