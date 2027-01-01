import type { Editor } from "@tiptap/core";
import { liftListItem, sinkListItem } from "@tiptap/pm/schema-list";
import { paragraphLookSchema } from "@/lib/templates/block-look/block-look-schemas";
import type { ParagraphLook } from "@/lib/templates/block-look/block-look-types";
import { nextIndent } from "./next-indent";
import { numberDecorations } from "./number-decorations";
import { selectedParagraphs } from "./selected-paragraphs";

// Moves the whole of every selected paragraph one step further in or out, all its lines alike; one step for Undo. In a list it changes the level of the item, which never leaves its list this way.
// A numbered heading stays, for its place is its number's. Says whether anything moved.
export function indentParagraphs(editor: Editor, way: "more" | "less"): boolean {
  const { state, view } = editor;
  // lists: how many lists a paragraph stands in, one in the other.
  const chosen = selectedParagraphs(state).map((one) => {
    const $pos = state.doc.resolve(one.pos);
    return { ...one, lists: Array.from({ length: $pos.depth + 1 }, (_one, depth) => $pos.node(depth).type.name).filter((name) => name === "listItem").length };
  });
  const item = state.schema.nodes.listItem;
  if (item && chosen.length > 0 && chosen.every(({ lists }) => lists > 0)) {
    if (way === "less" && chosen.some(({ lists }) => lists < 2)) return false;
    return (way === "more" ? sinkListItem(item) : liftListItem(item))(state, (tr) => view.dispatch(tr));
  }
  const numbered = new Set(numberDecorations(state.doc).decorations.map(({ from }) => from));
  const tr = state.tr;
  for (const { pos, node, lists } of chosen) {
    if (lists > 0 || numbered.has(pos)) continue;
    const { left = 0, ...rest } = (node.attrs.look ?? {}) as ParagraphLook;
    const next = nextIndent(left, way);
    if (next === left) continue;
    const look = next === 0 ? rest : { ...rest, left: next };
    if (paragraphLookSchema.safeParse(look).success) tr.setNodeAttribute(pos, "look", Object.keys(look).length > 0 ? look : null);
  }
  if (tr.docChanged) view.dispatch(tr);
  return tr.docChanged;
}
