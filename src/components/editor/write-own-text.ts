import type { EditorState, Transaction } from "@tiptap/pm/state";
import { dropDoubledStop } from "@/lib/templates/drop-doubled-stop";
import { OAK_FIELD } from "@/lib/templates/sections/oak-node-schemas";

// Puts these words in the place of the field at pos, looking as the field did, so that place no longer follows the value. Null when no field
// stands there any more. The other places are not touched.
export function writeOwnText(state: EditorState, pos: number, text: string): Transaction | null {
  const field = state.doc.nodeAt(pos);
  if (field?.type.name !== OAK_FIELD) return null;
  const { schema } = state;
  const lines = dropDoubledStop(text, state.doc.nodeAt(pos + 1)?.text ?? "").split(/\r?\n/);
  const nodes = lines.flatMap((line, index) => [...(index > 0 ? [schema.nodes.hardBreak!.create(null, null, field.marks)] : []), ...(line ? [schema.text(line, field.marks)] : [])]);
  return state.tr.replaceWith(pos, pos + 1, nodes);
}
