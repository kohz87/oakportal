import type { DocumentPageSize } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { buildDocx } from "@/lib/docx/build-docx";
import { bandFont } from "@/lib/templates/letter/band-font";
import { marginsInPage } from "@/lib/templates/margins/margins-in-page";
import { pageFontOf } from "@/lib/templates/page-font-of";
import { documentLetterRule } from "./document-letter-rule";
import { loadLetterhead } from "./load-letterhead";
import { loadLetterheadChrome } from "./load-letterhead-chrome";
import { loadPageSize } from "./load-page-size";
import { DEFAULT_PAGE_MARGINS, readPageMargins } from "./read-page-margins";
import { readEditableHtml } from "./read-editable-html";

// The Word file for a generated document: the same body, page size, margins and letterhead as its PDF.
export async function renderDocumentDocx(
  ctx: Ctx,
  doc: { title: string; content: string; templateId: string | null; pageSize: DocumentPageSize | null; useLetterhead: boolean },
): Promise<Uint8Array> {
  const letterhead = doc.useLetterhead ? await loadLetterhead(ctx) : null;
  const chrome = letterhead ? await loadLetterheadChrome(ctx, letterhead) : null;
  const pageFont = pageFontOf(doc.content);
  return buildDocx({
    title: doc.title,
    bodyHtml: readEditableHtml(doc.content),
    pageFont,
    follows: documentLetterRule(doc.content) === "now",
    pageSize: await loadPageSize(ctx, doc),
    margins: letterhead ? readPageMargins(letterhead.pageMargins) : DEFAULT_PAGE_MARGINS,
    textMargins: marginsInPage(doc.content),
    headerHtml: chrome?.header ?? "",
    footerHtml: chrome?.footer ?? "",
    bandFont: bandFont(pageFont, doc.pageSize === null),
  });
}
