import { escapeHtml } from "@/lib/templates/escape-html";
import { templatePageCss, type PageFont } from "@/lib/templates/template-page-css";

// The full printable document around a body, the same shell renderTemplateHtml makes. Edited text keeps the font its document was made with
// (pageFontOf).
export function wrapDocumentHtml(bodyHtml: string, font: PageFont = "georgia"): string {
  return (
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>' +
    escapeHtml("Document") +
    "</title><style>" +
    templatePageCss(font) +
    "</style></head><body><main>" +
    bodyHtml +
    "</main></body></html>"
  );
}
