import sanitizeHtml from "sanitize-html";

// Builder-written content (HTML fields) is shown to the public, so only plain text formatting survives.
export function sanitizeFormHtml(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: ["p", "b", "i", "strong", "em", "ul", "ol", "li", "br", "a", "h3", "h4"],
    allowedAttributes: { a: ["href"] },
    allowedSchemes: ["http", "https", "mailto"],
  });
}
