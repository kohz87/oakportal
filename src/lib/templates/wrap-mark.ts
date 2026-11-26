import { safeHref } from "./safe-href";
import type { TiptapMark } from "./tiptap-types";

// Wraps already-escaped inline HTML in the tag for one mark. Unknown marks are dropped.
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
    default:
      return html;
  }
}
