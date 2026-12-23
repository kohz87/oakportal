import { OAK_TAB } from "@/lib/templates/tabs/tab-html";
import type { EditorState } from "@tiptap/pm/state";
import type { Mark, Node as ProseNode } from "@tiptap/pm/model";
import type { FontKey } from "@/lib/templates/letter/document-fonts";
import { headingSizes } from "@/lib/templates/letter/heading-sizes";
import { isFontKey } from "@/lib/templates/letter/is-font-key";
import type { PageLetter } from "@/lib/templates/letter/page-letter";
import { sizeInPoints } from "@/lib/templates/letter/size-in-points";

// What the font and size controls show. "default": the page's own, where the page is not known (a partial); null: several.
export type SelectionLetter = { font: FontKey | "default" | null; sizePt: number | "default" | null };

// The font and size of the selected words, or of what is typed next at the cursor. Words without their own have those of the page.
export function selectionLetter(state: EditorState, page: PageLetter | undefined): SelectionLetter {
  const fonts = new Set<FontKey | "default">();
  const sizes = new Set<number | "default">();
  const add = (marks: readonly Mark[], block: ProseNode | null) => {
    const attrs = marks.find((mark) => mark.type.name === "textStyle")?.attrs;
    const heading = page && block?.type.name === "heading" ? headingSizes(page.sizePt)[Number(block.attrs.level) - 1] : undefined;
    fonts.add(isFontKey(attrs?.fontFamily) ? attrs.fontFamily : (page?.font ?? "default"));
    sizes.add(sizeInPoints(attrs?.fontSize as string | null) ?? heading ?? page?.sizePt ?? "default");
  };
  const { selection, storedMarks, doc } = state;
  for (const { $from, $to } of selection.ranges) {
    doc.nodesBetween($from.pos, $to.pos, (node, _pos, parent) => {
      if (node.isInline && !["hardBreak", OAK_TAB].includes(node.type.name)) add(node.marks, parent);
    });
  }
  if (selection.empty || fonts.size === 0) {
    fonts.clear();
    sizes.clear();
    add(storedMarks ?? selection.$from.marks(), selection.$from.parent);
  }
  const only = <T>(values: ReadonlySet<T>): T | null => (values.size === 1 ? [...values][0]! : null);
  return { font: only(fonts), sizePt: only(sizes) };
}
