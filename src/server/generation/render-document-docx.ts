import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { buildDocx } from "@/lib/docx/build-docx";
import { loadLetterhead } from "./load-letterhead";
import { loadLetterheadChrome } from "./load-letterhead-chrome";
import { DEFAULT_PAGE_MARGINS, readPageMargins } from "./read-page-margins";
import { readEditableHtml } from "./read-editable-html";

// The Word file for a generated document: the same body, page size, margins and letterhead as its PDF.
export async function renderDocumentDocx(
  ctx: Ctx,
  doc: { title: string; content: string; templateId: string | null; useLetterhead: boolean },
): Promise<Uint8Array> {
  const template = doc.templateId
    ? await getScopedDb(ctx).documentTemplate.findFirst({ where: { id: doc.templateId }, select: { pageSize: true } })
    : null;
  const letterhead = doc.useLetterhead ? await loadLetterhead(ctx) : null;
  const chrome = letterhead ? await loadLetterheadChrome(ctx, letterhead) : null;
  return buildDocx({
    title: doc.title,
    bodyHtml: readEditableHtml(doc.content),
    pageSize: template?.pageSize === "LETTER" ? "LETTER" : "A4",
    margins: letterhead ? readPageMargins(letterhead.pageMargins) : DEFAULT_PAGE_MARGINS,
    headerHtml: chrome?.header ?? "",
    footerHtml: chrome?.footer ?? "",
  });
}
