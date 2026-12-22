import { NodeSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import type { SignatureAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { SelectedSignature } from "./selected-signature";

// Changes settings of one signature block, and keeps it selected so that its settings stay open.
export function setSignatureAttrs(state: EditorState, { at }: SelectedSignature, changes: Partial<SignatureAttrs>): Transaction {
  const tr = Object.entries(changes).reduce((next, [name, value]) => next.setNodeAttribute(at, name, value), state.tr);
  return tr.setSelection(NodeSelection.create(tr.doc, at));
}
