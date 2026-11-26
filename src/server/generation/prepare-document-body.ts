import { sanitizeTemplateHtml } from "@/lib/templates/sanitize-template-html";

// Cleans edited document HTML with the template rules, then puts the print table class back
// (the sanitiser drops classes) so tables print with borders like generated ones.
export function prepareDocumentBody(html: string): string {
  return sanitizeTemplateHtml(html).replace(/<table(?=[\s>])/g, '<table class="tpl-table"');
}
