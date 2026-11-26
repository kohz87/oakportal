import { escapeHtml } from "@/lib/templates/escape-html";
import { templatePageCss } from "@/lib/templates/template-page-css";

// The full printable document around a body, the same shell renderTemplateHtml makes.
export function wrapDocumentHtml(bodyHtml: string): string {
  return (
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>' +
    escapeHtml("Document") +
    "</title><style>" +
    templatePageCss() +
    "</style></head><body><main>" +
    bodyHtml +
    "</main></body></html>"
  );
}
