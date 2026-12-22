import { NodeSelection, type EditorState } from "@tiptap/pm/state";
import { OAK_SIGNATURE, type SignatureAttrs } from "@/lib/templates/sections/oak-node-schemas";

export type SelectedSignature = { at: number; attrs: SignatureAttrs };

// The signature block that is selected as one piece, or null.
export function selectedSignature({ selection }: EditorState): SelectedSignature | null {
  if (!(selection instanceof NodeSelection) || selection.node.type.name !== OAK_SIGNATURE) return null;
  return { at: selection.from, attrs: selection.node.attrs as SignatureAttrs };
}
