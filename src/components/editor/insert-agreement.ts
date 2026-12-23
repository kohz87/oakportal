import { NodeSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import type { AgreementPart, AgreementPrints } from "@/lib/templates/sections/agreement-attrs-schema";
import { OAK_AGREEMENT } from "@/lib/templates/sections/oak-node-schemas";
import { putNodeAfter } from "./put-node-after";

const STANDARD: Record<AgreementPart, AgreementPrints> = {
  services: { part: "services", newPage: false, align: null },
  fees: { part: "fees", rows: null },
  companies: { part: "companies", lines: null },
};

// Puts an agreement's services, fee table or companies after the paragraph the cursor is in, in the standard layout, and selects the block so that its
// settings open.
export function insertAgreement(state: EditorState, part: AgreementPart): Transaction {
  const { tr, at } = putNodeAfter(state, state.schema.nodes[OAK_AGREEMENT]!.create({ prints: STANDARD[part] }));
  return tr.setSelection(NodeSelection.create(tr.doc, at)).scrollIntoView();
}
