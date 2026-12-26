import { DEFAULT_LETTER, type PageLetter } from "@/lib/templates/letter/page-letter";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// What the first converters wrote on a resolution, whatever letters the Word file had: Oakportal's own font, at 12 points for its heading and 11 for its wording.
const WRITTEN = { heading: "12pt", paragraph: "11pt" } as const;

// The text of a resolution in the letters of its own template, where an old conversion set it in Oakportal's: the heading as large as the text, as in Word, and the wording as the page.
export function repairResolutionLetters(node: TiptapNode, page: PageLetter): TiptapNode {
  if (page.font === DEFAULT_LETTER.font && page.sizePt === DEFAULT_LETTER.sizePt) return node;
  if (!(node.type === "heading" || node.type === "paragraph")) return node.content ? { ...node, content: node.content.map((child) => repairResolutionLetters(child, page)) } : node;
  const size = WRITTEN[node.type];
  return {
    ...node,
    ...(node.content
      ? {
          content: node.content.map((child) => {
            const at = child.marks?.findIndex((mark) => mark.type === "textStyle" && mark.attrs?.fontFamily === DEFAULT_LETTER.font && mark.attrs.fontSize === size) ?? -1;
            if (at < 0) return child;
            const { marks, ...rest } = child;
            const others = marks!.flatMap((mark, i) => (i !== at ? [mark] : node.type === "heading" ? [{ ...mark, attrs: { ...mark.attrs, fontFamily: null, fontSize: page.sizePt + "pt" } }] : []));
            return others.length > 0 ? { ...rest, marks: others } : rest;
          }),
        }
      : {}),
  };
}
