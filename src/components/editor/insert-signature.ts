import { NodeSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import { OAK_SIGNATURE, SIGNATURE_FIELDS, type SignatureAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { putNodeAfter } from "./put-node-after";

// Puts a signature block after the paragraph the cursor is in, and selects it so that its settings open. role is what the person signs as.
export function insertSignature(state: EditorState, role: string): Transaction {
  const attrs: SignatureAttrs = { role, fields: [...SIGNATURE_FIELDS] };
  const { tr, at } = putNodeAfter(state, state.schema.nodes[OAK_SIGNATURE]!.create(attrs));
  return tr.setSelection(NodeSelection.create(tr.doc, at)).scrollIntoView();
}
