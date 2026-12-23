import { escapeHtml } from "@/lib/templates/escape-html";
import { cellPageCss } from "@/lib/templates/block-look/cell-page-css";
import { listPageCss } from "@/lib/templates/block-look/list-page-css";
import { tabPageCss } from "@/lib/templates/tabs/tab-page-css";
import { letterMeta } from "@/lib/templates/letter/letter-meta";
import type { LetterRule } from "@/lib/templates/letter/letter-rule";
import { ownMarginsCss } from "@/lib/templates/margins/own-margins-css";
import { templatePageCss, type PageFont, type PageMargins } from "@/lib/templates/template-page-css";

// The full printable document around a body, the same shell renderTemplateHtml makes. Edited text keeps the font its document was made with
// (pageFontOf), its rule for fonts and sizes (document-letter-rule.ts), and the page margins of its own (margins-in-page.ts), null for the workspace's.
export function wrapDocumentHtml(bodyHtml: string, font: PageFont = "georgia", rule: LetterRule = "now", margins: PageMargins | null = null): string {
  return (
    '<!doctype html><html lang="en"><head><meta charset="utf-8">' +
    letterMeta(bodyHtml, rule) +
    "<title>" +
    escapeHtml("Document") +
    "</title><style>" +
    templatePageCss(font) +
    listPageCss(bodyHtml) +
    cellPageCss(bodyHtml) +
    tabPageCss(bodyHtml) +
    ownMarginsCss(margins) +
    "</style></head><body><main>" +
    bodyHtml +
    "</main></body></html>"
  );
}
