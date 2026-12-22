import sanitize from "sanitize-html";
import { MAX_NUMBER_LEVEL, NUMBER_STEP_PT } from "./numbering/number-styles";

const STEPS = Array.from({ length: MAX_NUMBER_LEVEL }, (_, i) => NUMBER_STEP_PT * (i + 1)).join("|");

// Cleans letterhead and other HTML before it is stored or printed. Only a small set of tags,
// text alignment, colour, numbering and page-break styles, and http, https and mailto links and embedded (data:) images are kept.
export function sanitizeTemplateHtml(html: string): string {
  return sanitize(html, {
    allowedTags: ["p", "br", "div", "span", "strong", "b", "em", "i", "u", "s", "code", "pre", "hr", "blockquote", "h1", "h2", "h3", "h4", "ul", "ol", "li", "table", "tbody", "thead", "tr", "td", "th", "img", "a"],
    allowedAttributes: {
      a: ["href"],
      img: ["src", "alt", "width", "height"],
      "*": ["style"],
    },
    allowedSchemes: ["http", "https", "mailto"],
    allowedSchemesByTag: { img: ["data"] },
    allowedStyles: {
      "*": {
        "text-align": [/^(left|right|center|justify)$/],
        "font-size": [/^\d{1,2}(px|pt)$/],
        color: [/^#[0-9a-f]{3,6}$/i],
        // Exactly what numbered sections print (block-style.ts, number-styles.ts); a browser writes 0 as 0px.
        "margin-left": [new RegExp("^(" + STEPS + ")pt$")],
        "text-indent": [new RegExp("^(-" + NUMBER_STEP_PT + "pt|0|0px)$")],
        "min-width": [new RegExp("^" + NUMBER_STEP_PT + "pt$")],
        display: [/^inline-block$/],
        // A new page before a block, and a block (a signature block) that is not split over two pages.
        "break-before": [/^page$/],
        "break-inside": [/^avoid$/],
      },
    },
    allowProtocolRelative: false,
    // A picture with no usable source (missing, "null", relative, or anything but an embedded image: the PDF printer fetches nothing from the web) would print as a broken image, so it is dropped.
    exclusiveFilter: (frame) => frame.tag === "img" && !/^data:image\//i.test(frame.attribs.src ?? ""),
  });
}
