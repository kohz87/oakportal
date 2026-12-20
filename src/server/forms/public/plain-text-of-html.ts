import sanitizeHtml from "sanitize-html";

const BREAK_OR_BLOCK_END = /<br\s*\/?>|<\/(?:p|div|li|h[1-6]|tr|td|th|ul|ol|table)\s*>/gi;
const ENTITY = /&(amp|lt|gt|quot|#39|#x27|nbsp);/g;
const ENTITY_VALUE: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", "#x27": "'", nbsp: " " };

// Every tag removed, script and style text dropped, entities decoded once, whitespace collapsed. Used for search text,
// link text and heading text, so markup never reaches a plain-text place.
export function plainTextOfHtml(html: string): string {
  const spaced = html.replace(BREAK_OR_BLOCK_END, " ");
  const stripped = sanitizeHtml(spaced, { allowedTags: [], allowedAttributes: {} });
  return stripped.replace(ENTITY, (_match, name: string) => ENTITY_VALUE[name] ?? "").replace(/\s+/g, " ").trim();
}
