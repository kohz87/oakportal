import { isBlankHtml } from "@/lib/templates/is-blank-html";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { sanitizeTemplateHtml } from "@/lib/templates/sanitize-template-html";
import { holdsWording } from "./holds-wording";

// The words of a section that are kept only as HTML, as they come from an older import: cleaned, for its page to open as text (LibraryEditor). Null for every other section; the notice that
// stands for a Word file is no words of its own.
export function oldSectionText({ content, contentJson }: { content: string; contentJson: unknown }): string | null {
  if (isOakDocTemplate(contentJson) || content.includes("data-oakdoc-") || isBlankHtml(content)) return null;
  return holdsWording(contentJson) ? null : sanitizeTemplateHtml(content);
}
