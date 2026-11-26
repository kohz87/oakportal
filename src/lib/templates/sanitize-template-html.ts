import sanitize from "sanitize-html";

// Cleans letterhead and other HTML before it is stored or printed. Only a small set of tags,
// text alignment and colour styles, and http, https, mailto and data image links are kept.
export function sanitizeTemplateHtml(html: string): string {
  return sanitize(html, {
    allowedTags: ["p", "br", "div", "span", "strong", "b", "em", "i", "u", "s", "code", "pre", "hr", "blockquote", "h1", "h2", "h3", "h4", "ul", "ol", "li", "table", "tbody", "thead", "tr", "td", "th", "img", "a"],
    allowedAttributes: {
      a: ["href"],
      img: ["src", "alt", "width", "height"],
      "*": ["style"],
    },
    allowedSchemes: ["http", "https", "mailto"],
    allowedSchemesByTag: { img: ["data", "https"] },
    allowedStyles: {
      "*": {
        "text-align": [/^(left|right|center|justify)$/],
        "font-size": [/^\d{1,2}(px|pt)$/],
        color: [/^#[0-9a-f]{3,6}$/i],
      },
    },
    allowProtocolRelative: false,
  });
}
