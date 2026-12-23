import type { Editor } from "@tiptap/core";
import { FIELD_LOOK, type FieldLook } from "@/lib/templates/field-look/field-look-types";
import { selectedFields } from "./selected-fields";

const PLAIN: FieldLook = { date: null, letterCase: null, paragraphs: false };

// Changes how the selected fields print. One step for Undo; a field that prints plainly again has no mark.
export function setFieldLook(editor: Editor, change: Partial<Pick<FieldLook, "date" | "letterCase">>): void {
  const { state, view } = editor;
  const type = state.schema.marks[FIELD_LOOK];
  if (!type) return;
  const tr = state.tr;
  for (const { from, to, look } of selectedFields(state)) {
    const next = { ...PLAIN, ...look, ...change };
    if (next.date || next.letterCase || next.paragraphs) tr.addMark(from, to, type.create(next));
    else tr.removeMark(from, to, type);
  }
  if (tr.docChanged) view.dispatch(tr);
}
