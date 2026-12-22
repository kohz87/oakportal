import type { DocumentPageSize } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { htmlToPdf } from "@/lib/pdf/html-to-pdf";
import { loadLetterhead } from "./load-letterhead";
import { loadLetterheadChrome } from "./load-letterhead-chrome";
import { loadPageSize } from "./load-page-size";
import { DEFAULT_PAGE_MARGINS, readPageMargins } from "./read-page-margins";

// Prints document HTML to PDF bytes with its own page size and the letterhead when the document uses it. Stores nothing.
export async function printDocumentPdf(
  ctx: Ctx,
  doc: { templateId: string | null; pageSize: DocumentPageSize | null; useLetterhead: boolean },
  html: string,
): Promise<Uint8Array> {
  const letterhead = doc.useLetterhead ? await loadLetterhead(ctx) : null;
  const chrome = letterhead ? await loadLetterheadChrome(ctx, letterhead) : null;
  return htmlToPdf({
    html,
    pageSize: await loadPageSize(ctx, doc),
    margins: letterhead ? readPageMargins(letterhead.pageMargins) : DEFAULT_PAGE_MARGINS,
    header: chrome?.header,
    footer: chrome?.footer,
  });
}
