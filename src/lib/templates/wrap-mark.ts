import { DOCUMENT_FONTS } from "./letter/document-fonts";
import { fontSizeCss } from "./letter/font-size-css";
import { isFontKey } from "./letter/is-font-key";
import { safeHref } from "./safe-href";
import type { TiptapMark } from "./tiptap-types";

// Wraps already-escaped inline HTML in the tag for one mark. Unknown marks are dropped, and so is a font or size that is not of the list.
export function wrapMark(html: string, mark: TiptapMark): string {
  switch (mark.type) {
    case "bold":
      return "<strong>" + html + "</strong>";
    case "italic":
      return "<em>" + html + "</em>";
    case "underline":
      return "<u>" + html + "</u>";
    case "strike":
      return "<s>" + html + "</s>";
    case "code":
      return "<code>" + html + "</code>";
    case "link": {
      const href = safeHref(mark.attrs?.href);
      return href === null ? html : '<a href="' + href + '">' + html + "</a>";
    }
    case "textStyle": {
      const { color, fontFamily, fontSize } = mark.attrs ?? {};
      const size = typeof fontSize === "string" ? fontSizeCss(fontSize) : null;
      const styles = [
        typeof color === "string" && /^#[0-9a-f]{3,6}$/i.test(color) ? "color:" + color : "",
        isFontKey(fontFamily) ? "font-family:" + DOCUMENT_FONTS[fontFamily].stack : "",
        size ? "font-size:" + size : "",
      ].filter(Boolean);
      return styles.length > 0 ? '<span style="' + styles.join(";") + '">' + html + "</span>" : html;
    }
    default:
      return html;
  }
}
