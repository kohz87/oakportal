import { sanitizeTemplateHtml } from "@/lib/templates/sanitize-template-html";

// Cleans edited document HTML with the template rules, then puts the print table class back
// (the sanitiser drops classes) so tables print with borders like generated ones.
// letters: see sanitizeTemplateHtml; what a person sends was opened without the fonts and sizes that never printed, so all it names is chosen.
export function prepareDocumentBody(html: string, letters: "now" | "before" = "now"): string {
  return sanitizeTemplateHtml(html, letters).replace(/<table(?=[\s>])/g, '<table class="tpl-table"');
}
