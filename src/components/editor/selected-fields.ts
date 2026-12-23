import type { EditorState } from "@tiptap/pm/state";
import type { FieldLook } from "@/lib/templates/field-look/field-look-types";
import { FIELD_TOKEN } from "@/lib/templates/placeholder-token";
import { OAK_FIELD } from "@/lib/templates/sections/oak-node-schemas";
import type { Mark } from "@tiptap/pm/model";
import { nodeFieldLook } from "./node-field-look";

export type SelectedField = { from: number; to: number; look: FieldLook | null };

// The fields the selection touches, or the one the cursor is in: the {{key}} text of a template, or the live fields of a document.
export function selectedFields({ doc, selection }: Pick<EditorState, "doc" | "selection">): SelectedField[] {
  const found: SelectedField[] = [];
  const add = (from: number, to: number, marks: readonly Mark[]) => {
    const touches = selection.empty ? selection.from >= from && selection.from <= to : selection.from < to && selection.to > from;
    if (touches) found.push({ from, to, look: nodeFieldLook(marks) });
  };
  const { $from, $to } = selection;
  doc.nodesBetween($from.start($from.depth), Math.min(doc.content.size, Math.max($to.end($to.depth), selection.to)), (node, pos) => {
    if (node.type.name === OAK_FIELD) add(pos, pos + node.nodeSize, node.marks);
    if (node.isText) for (const match of node.text!.matchAll(FIELD_TOKEN)) add(pos + match.index, pos + match.index + match[0].length, node.marks);
  });
  return found;
}
