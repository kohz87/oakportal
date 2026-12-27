import { fieldPlaceholder } from "@/lib/templates/field-look/field-placeholder";
import { FIELD_TOKEN } from "@/lib/templates/placeholder-token";

const LETTER = /\S/g;
// Names the style sheet draws in the place of a code: a field of a template, and a reference to a section.
const DRAWN = ".tpl-token-named,.tpl-ref";
// Only on the screen: the room before a page, what a signature block is for, and the line that stands for wording of the library.
const UNPRINTED = ".oak-room,.tpl-sign-for,.tpl-link-line,.ProseMirror-separator,.ProseMirror-trailingBreak";

export type FoundLetter = { text: Text; offset: number } | { element: Element };

// The letter with this number, spaces not counted, of what the editor shows in root: its place in the text, or the element that draws it; a picture counts as one. Counted as in the printed copy (printed-letters.ts). Null when there are fewer.
export function findLetter(root: Node, count: number): FoundLetter | null {
  let left = count;
  const visit = (node: Node): FoundLetter | null => {
    if (node instanceof Text) {
      // A field with the cursor in it shows its code, and prints its name.
      const isOpen = node.parentElement?.closest(".oak-field-on:not(.tpl-token-named)");
      const [field] = isOpen ? node.data.matchAll(FIELD_TOKEN) : [];
      if (field) {
        const size = fieldPlaceholder(field[1]!, null).replace(/\s/g, "").length;
        if (left < size) return { text: node, offset: field.index };
        left -= size;
        return null;
      }
      for (const letter of node.data.matchAll(LETTER)) if (left-- === 0) return { text: node, offset: letter.index };
      return null;
    }
    if (!(node instanceof Element) || node.matches(UNPRINTED)) return null;
    if (node.nodeName === "IMG") return left-- === 0 ? { element: node } : null;
    if (node.matches(DRAWN)) {
      const size = (node.getAttribute("data-label") ?? "").replace(/\s/g, "").length;
      if (left < size) return { element: node };
      left -= size;
      return null;
    }
    for (const child of node.childNodes) {
      const found = visit(child);
      if (found) return found;
    }
    return null;
  };
  return visit(root);
}
