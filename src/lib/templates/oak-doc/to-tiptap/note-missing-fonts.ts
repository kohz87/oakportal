import { nextFont } from "@/lib/pdf-fonts/next-font";
import { DOCUMENT_FONTS, FONT_KEYS, type FontKey } from "@/lib/templates/letter/document-fonts";
import type { PageLetter } from "@/lib/templates/letter/page-letter";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { addNote } from "./add-note";
import type { Converter } from "./convert-types";

// Reports each font the new template uses whose files are not on this server (bundled), with the one its words print in until they are.
export function noteMissingFonts(cx: Converter, page: PageLetter | null, content: readonly TiptapNode[], bundled: readonly FontKey[]): void {
  const used = new Set<unknown>([page?.font]);
  const walk = (nodes: readonly TiptapNode[]): void => {
    for (const node of nodes) {
      for (const mark of node.marks ?? []) used.add(mark.attrs?.fontFamily);
      walk(node.content ?? []);
    }
  };
  walk(content);
  cx.place = "The font of the text";
  for (const key of FONT_KEYS.filter((one) => used.has(one) && !bundled.includes(one))) {
    const next = nextFont(key, bundled);
    addNote(cx, "changed", "font-missing", "Text in " + DOCUMENT_FONTS[key].label + " prints in " + (next ? DOCUMENT_FONTS[next].label : "another font") + " in the PDF, because the files of that font are not on this server.");
  }
}
