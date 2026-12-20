import { escapeHtml } from "@/lib/templates/escape-html";
import { pdfColSpan } from "./pdf-col-span";
import type { PdfInfoBlock } from "./pdf-types";

// An info block: a heading, a text block, or a FAQ. html is already sanitised by the caller. An empty block prints nothing.
export function renderPdfInfoBlock(block: PdfInfoBlock): string {
  const span = pdfColSpan(block.width);
  const placement = block.breakBefore ? "1 / span " + span : "span " + span;
  const body: string[] = [];
  if (block.kind === "heading" && block.title !== "") {
    body.push(`<h${block.level}>${escapeHtml(block.title)}</h${block.level}>`);
  }
  if (block.kind === "faq" && block.faq.length > 0) {
    if (block.title !== "") body.push(`<h2>${escapeHtml(block.title)}</h2>`);
    for (const item of block.faq) {
      body.push(`<div class="faq-item"><div class="faq-question">${escapeHtml(item.question)}</div><div>${item.answerHtml}</div></div>`);
    }
  }
  if (block.kind !== "faq" && block.html !== "") body.push(`<div>${block.html}</div>`);
  if (body.length === 0) return "";
  return `<div class="info" style="grid-column: ${placement}">${body.join("")}</div>`;
}
