import { escapeHtml } from "@/lib/templates/escape-html";
import { letterMeta } from "@/lib/templates/letter/letter-meta";
import type { LetterRule } from "@/lib/templates/letter/letter-rule";
import { templatePageCss, type PageFont } from "@/lib/templates/template-page-css";

// The full printable document around a body, the same shell renderTemplateHtml makes. Edited text keeps the font its document was made with
// (pageFontOf), and its rule for fonts and sizes (document-letter-rule.ts).
export function wrapDocumentHtml(bodyHtml: string, font: PageFont = "georgia", rule: LetterRule = "now"): string {
  return (
    '<!doctype html><html lang="en"><head><meta charset="utf-8">' +
    letterMeta(bodyHtml, rule) +
    "<title>" +
    escapeHtml("Document") +
    "</title><style>" +
    templatePageCss(font) +
    "</style></head><body><main>" +
    bodyHtml +
    "</main></body></html>"
  );
}
