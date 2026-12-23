import { OAK_TAB } from "@/lib/templates/tabs/tab-html";
import type { Node as ProseNode } from "@tiptap/pm/model";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { DOCUMENT_FONTS } from "@/lib/templates/letter/document-fonts";
import { fontSizeCss } from "@/lib/templates/letter/font-size-css";
import { isFontKey } from "@/lib/templates/letter/is-font-key";

const seen = new WeakMap<ProseNode, DecorationSet>();

// A paragraph, heading or list item whose words are all in one font or size takes it too, so its number, its bullet and the height of its lines
// look as they print (follow-letter.ts does the same for the page). Drawn over the text, never stored.
export function letterDecorations(doc: ProseNode): DecorationSet {
  const known = seen.get(doc);
  if (known) return known;
  const found: Decoration[] = [];
  doc.descendants((node, pos) => {
    if (!node.isTextblock && node.type.name !== "listItem") return !node.isInline;
    const fonts = new Set<unknown>();
    const sizes = new Set<unknown>();
    node.descendants((inner) => {
      if (!inner.isInline || ["hardBreak", OAK_TAB].includes(inner.type.name) || (inner.isText && inner.text!.trim() === "")) return;
      const attrs = inner.marks.find((mark) => mark.type.name === "textStyle")?.attrs;
      fonts.add(attrs?.fontFamily ?? null);
      sizes.add(attrs?.fontSize ?? null);
    });
    const [font] = fonts;
    const [size] = sizes;
    const style = [fonts.size === 1 && isFontKey(font) ? "font-family:" + DOCUMENT_FONTS[font].stack : "", sizes.size === 1 && fontSizeCss(size) ? "font-size:" + String(size) : ""].filter(Boolean).join(";");
    if (style) found.push(Decoration.node(pos, pos + node.nodeSize, { style }));
  });
  const set = DecorationSet.create(doc, found);
  seen.set(doc, set);
  return set;
}
