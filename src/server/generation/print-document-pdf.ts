import type { DocumentPageSize } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { htmlToSignablePdf } from "@/lib/pdf/html-to-signable-pdf";
import type { SignAnchor } from "@/lib/pdf/sign-anchor-schema";
import { loadLetterhead } from "./load-letterhead";
import { loadLetterheadChrome } from "./load-letterhead-chrome";
import { loadPageSize } from "./load-page-size";
import { DEFAULT_PAGE_MARGINS, readPageMargins } from "./read-page-margins";
import { letterheadMark } from "./signing/seal/letterhead-mark";

// Prints document HTML to PDF bytes with its own page size and the letterhead when the document uses it, and says
// where its signature blocks stand. Stores nothing. A document made before documents kept their own page size (none is stored on it)
// also keeps the letterhead where it stood then. letterhead: the mark of the one that was used.
export async function printDocumentPdf(
  ctx: Ctx,
  doc: { templateId: string | null; pageSize: DocumentPageSize | null; useLetterhead: boolean },
  html: string,
): Promise<{ bytes: Uint8Array; anchors: SignAnchor[]; letterhead: string }> {
  const letterhead = doc.useLetterhead ? await loadLetterhead(ctx) : null;
  const chrome = letterhead ? await loadLetterheadChrome(ctx, letterhead) : null;
  const printed = await htmlToSignablePdf({
    html,
    pageSize: await loadPageSize(ctx, doc),
    margins: letterhead ? readPageMargins(letterhead.pageMargins) : DEFAULT_PAGE_MARGINS,
    header: chrome?.header,
    footer: chrome?.footer,
    oldBands: doc.pageSize === null,
  });
  return { ...printed, letterhead: letterheadMark(letterhead) };
}
