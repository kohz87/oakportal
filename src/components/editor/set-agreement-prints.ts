import { NodeSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import type { AgreementPrints } from "@/lib/templates/sections/agreement-attrs-schema";
import type { SelectedAgreement } from "./selected-agreement";

// Changes what one agreement block prints, and keeps it selected so that its settings stay open.
export function setAgreementPrints(state: EditorState, { at }: SelectedAgreement, prints: AgreementPrints): Transaction {
  const tr = state.tr.setNodeAttribute(at, "prints", prints);
  return tr.setSelection(NodeSelection.create(tr.doc, at));
}
