import sanitize from "sanitize-html";
import { cleanCellSpans } from "./block-look/clean-cell-spans";
import { cleanLookStyle } from "./block-look/clean-look-style";
import { LOOK_PROPERTY } from "./block-look/look-style";
import { rewriteLookStyles } from "./block-look/rewrite-look-styles";
import { cleanFontFamily } from "./letter/clean-font-family";
import { DOCUMENT_FONTS } from "./letter/document-fonts";
import { BEFORE_SIZE_CSS, FONT_SIZE_CSS } from "./letter/font-size-css";
import { MAX_NUMBER_LEVEL, NUMBER_STEP_PT } from "./numbering/number-styles";

const SPANS = ["colspan", "rowspan"];
const STEPS = Array.from({ length: MAX_NUMBER_LEVEL }, (_, i) => NUMBER_STEP_PT * (i + 1)).join("|");
const FONTS = Object.values(DOCUMENT_FONTS).map((font) => new RegExp("^" + font.stack + "$"));

// Cleans letterhead and other HTML before it is stored or printed. Only a small set of tags,
// text alignment, colour, the fonts of the list (letter/document-fonts.ts) and sizes, numbering and page-break styles, and http, https and mailto links and embedded (data:) images are kept.
// letters: "now" for the text of a template or document made or saved since fonts can be chosen. Without it only what printed before is kept: whole
// sizes and no fonts, so a letterhead or an older page that names more prints as it always did.
export function sanitizeTemplateHtml(html: string, letters: "now" | "before" = "before"): string {
  const clean = (style: string) => cleanLookStyle(letters === "now" ? cleanFontFamily(style) : style);
  return rewriteLookStyles(sanitize(html, {
    allowedTags: ["p", "br", "div", "span", "strong", "b", "em", "i", "u", "s", "code", "pre", "hr", "blockquote", "h1", "h2", "h3", "h4", "ul", "ol", "li", "table", "tbody", "thead", "tr", "td", "th", "img", "a"],
    allowedAttributes: {
      a: ["href"],
      img: ["src", "alt", "width", "height"],
      "*": ["style"],
      ...(html.includes(LOOK_PROPERTY) ? { td: SPANS, th: SPANS } : {}),
    },
    allowedSchemes: ["http", "https", "mailto"],
    allowedSchemesByTag: { img: ["data"] },
    allowedStyles: {
      "*": {
        "text-align": [/^(left|right|center|justify)$/],
        ...(letters === "now" ? { "font-family": FONTS } : {}),
        "font-size": [letters === "now" ? FONT_SIZE_CSS : BEFORE_SIZE_CSS],
        color: [/^#[0-9a-f]{3,6}$/i],
        // Exactly what numbered sections print (block-style.ts, number-styles.ts); a browser writes 0 as 0px.
        "margin-left": [new RegExp("^(" + STEPS + ")pt$")],
        "text-indent": [new RegExp("^(-" + NUMBER_STEP_PT + "pt|0|0px)$")],
        "min-width": [new RegExp("^" + NUMBER_STEP_PT + "pt$")],
        display: [/^inline-block$/],
        // A new page before a block, and a block (a signature block) that is not split over two pages.
        "break-before": [/^page$/],
        "break-inside": [/^avoid$/],
        // The spacing and lines of a paragraph, table or cell: the marker alone, which has been read and written again by then.
        [LOOK_PROPERTY]: [/^[a-z0-9 =_.-]+$/],
      },
    },
    ...(letters === "before" && !html.includes(LOOK_PROPERTY) ? {} : { transformTags: { "*": (tagName, attribs) => ({ tagName, attribs: cleanCellSpans(tagName, attribs.style ? { ...attribs, style: clean(attribs.style) } : attribs) }) } }),
    allowProtocolRelative: false,
    // A picture with no usable source (missing, "null", relative, or anything but an embedded image: the PDF printer fetches nothing from the web) would print as a broken image, so it is dropped.
    exclusiveFilter: (frame) => frame.tag === "img" && !/^data:image\//i.test(frame.attribs.src ?? ""),
  }));
}
