import type { EditorState, Transaction } from "@tiptap/pm/state";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { PieceRange } from "./piece-ranges";

// Changes settings of one section. Its text and the cursor stay as they are.
export function setSectionAttrs(state: EditorState, piece: PieceRange, changes: Partial<Omit<SectionAttrs, "id">>): Transaction {
  return Object.entries(changes).reduce((tr, [name, value]) => tr.setNodeAttribute(piece.from, name, value), state.tr);
}
