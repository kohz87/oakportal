import type { RichContent } from "./public-form-view";
import { sanitizeFormHtml } from "./sanitize-form-html";

// Oakcloud's hasHtmlMarkup: a tag-like run. "a < b" is plain text.
const HAS_MARKUP = /<\/?[a-z][\s\S]*>/i;

// Stored help or body text as shown to the public: plain text (line breaks kept) or sanitised HTML. Blank reads as null.
export function toRichContent(raw: string | null | undefined): RichContent | null {
  if (raw === null || raw === undefined) return null;
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  if (HAS_MARKUP.test(trimmed)) {
    const html = sanitizeFormHtml(trimmed).trim();
    return html === "" ? null : { kind: "html", html };
  }
  return { kind: "text", text: trimmed };
}
