import { NodeSelection, type EditorState } from "@tiptap/pm/state";
import type { AgreementPrints } from "@/lib/templates/sections/agreement-attrs-schema";
import { OAK_AGREEMENT } from "@/lib/templates/sections/oak-node-schemas";

export type SelectedAgreement = { at: number; prints: AgreementPrints };

// The agreement block that is selected as one piece, or null.
export function selectedAgreement({ selection }: EditorState): SelectedAgreement | null {
  if (!(selection instanceof NodeSelection) || selection.node.type.name !== OAK_AGREEMENT) return null;
  return { at: selection.from, prints: selection.node.attrs.prints as AgreementPrints };
}
