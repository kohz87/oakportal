import type { EditorState, Transaction } from "@tiptap/pm/state";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { newSectionId } from "@/lib/templates/sections/new-section-id";
import { OAK_SECTION } from "@/lib/templates/sections/oak-node-schemas";
import { pieceRanges } from "./piece-ranges";
import { putCursorIn } from "./put-cursor-in";
import { selectedPiece } from "./selected-piece";
import { wrapPiece } from "./wrap-piece";

// Adds an empty section after the one the cursor is in. The first section of a template also puts the text already there in a section of its
// own, so nothing is left outside; a template that is still blank just becomes the new section.
export function insertSection(state: EditorState): Transaction {
  const { schema, doc } = state;
  const section = schema.nodes[OAK_SECTION]!.createAndFill(newSectionAttrs(newSectionId(), "New section", "on"))!;
  if (pieceRanges(doc).some((piece) => piece.attrs)) {
    const at = selectedPiece(state)?.to ?? doc.content.size;
    return putCursorIn(state.tr.insert(at, section), at);
  }
  const whole = { attrs: null, from: 0, to: doc.content.size };
  if (doc.childCount === 1 && doc.firstChild?.isTextblock && doc.firstChild.content.size === 0) return putCursorIn(state.tr.replaceWith(0, whole.to, section), 0);
  const tr = wrapPiece(state, whole);
  const at = tr.doc.content.size;
  return putCursorIn(tr.insert(at, section), at);
}
