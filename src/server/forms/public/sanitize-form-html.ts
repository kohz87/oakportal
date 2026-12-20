import sanitizeHtml from "sanitize-html";

// Builder-written and imported content (HTML fields, hints, info blocks, FAQ answers) is shown to the public and to staff,
// so only what Oakcloud's content uses survives: text formatting, headings, lists, tables, spans, links and https images.
// No style, class, id, script or event handler ever passes. Links always open in a new tab with rel noopener; an image is
// only kept when its address is https, and always loads lazily without sending a referrer.
const TAGS = [
  "p", "br", "b", "strong", "i", "em", "u", "s", "sub", "sup", "span", "div", "blockquote", "hr",
  "ul", "ol", "li", "h1", "h2", "h3", "h4", "h5", "h6",
  "table", "thead", "tbody", "tfoot", "tr", "th", "td", "caption", "colgroup", "col",
  "a", "img",
];

export function sanitizeFormHtml(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: TAGS,
    allowedAttributes: {
      a: ["href", "target", "rel"],
      img: ["src", "alt", "width", "height", "loading", "referrerpolicy"],
      td: ["colspan", "rowspan"],
      th: ["colspan", "rowspan", "scope"],
      col: ["span"],
      colgroup: ["span"],
    },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowedSchemesByTag: { img: ["https"] },
    allowProtocolRelative: false,
    // An image whose address was refused has nothing to show.
    exclusiveFilter: (frame) => frame.tag === "img" && !frame.attribs.src,
    transformTags: {
      a: sanitizeHtml.simpleTransform("a", { target: "_blank", rel: "noopener noreferrer" }, true),
      img: sanitizeHtml.simpleTransform("img", { loading: "lazy", referrerpolicy: "no-referrer" }, true),
    },
  });
}
