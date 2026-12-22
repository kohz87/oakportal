import type { EditorState, Transaction } from "@tiptap/pm/state";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { newSectionId } from "@/lib/templates/sections/new-section-id";
import { OAK_SECTION } from "@/lib/templates/sections/oak-node-schemas";
import type { PieceRange } from "./piece-ranges";
import { putCursorIn } from "./put-cursor-in";

// Makes text that is outside the sections a section of its own. It is required, because that text always printed.
export function wrapPiece(state: EditorState, piece: PieceRange): Transaction {
  const attrs = newSectionAttrs(newSectionId(), "Main text", "required");
  const section = state.schema.nodes[OAK_SECTION]!.create(attrs, state.doc.slice(piece.from, piece.to).content);
  return putCursorIn(state.tr.replaceWith(piece.from, piece.to, section), piece.from);
}
