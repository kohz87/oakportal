import type { Mark } from "@tiptap/pm/model";
import type { EditorState, Transaction } from "@tiptap/pm/state";
import { FIELD_LOOK } from "@/lib/templates/field-look/field-look-types";
import type { ASKED_DATE_LOOKS } from "@/lib/templates/field-look/asked-date-looks";
import type { FieldDefinition } from "@/lib/templates/own-fields/field-definition-schema";
import { readDefinitions } from "@/lib/templates/own-fields/read-definitions";
import { dateNodes } from "../date-nodes";
import { fieldTokens } from "./field-tokens";

export type DateLook = (typeof ASKED_DATE_LOOKS)[number];

// Keeps what a field is with the text, in the place of what it was, and with put puts it where the cursor is (a date in the look that was picked), in the place of the selected words, of which before stays: one step for Undo, also with the way there (go-to-insert-place.ts). The words
// round it keep their letters, and so does the field. One that is no date any more loses the date look its places had.
export function writeField(state: EditorState, field: FieldDefinition, put: { look: DateLook | null; before?: string; go?: (step: { tr: Transaction }) => void } | null = null): Transaction {
  const fields = readDefinitions(state.doc);
  const tr = state.tr.setDocAttribute("fields", fields.some(({ key }) => key === field.key) ? fields.map((one) => (one.key === field.key ? field : one)) : [...fields, field]);
  const mark = state.schema.marks[FIELD_LOOK];
  if (field.type !== "date" && mark) {
    for (const { from, to, node } of fieldTokens(state.doc, field.key)) {
      const look = node?.marks.find(({ type }) => type === mark);
      if (!look?.attrs.date) continue;
      tr.removeMark(from, to, mark);
      if (look.attrs.letterCase || look.attrs.paragraphs) tr.addMark(from, to, mark.create({ ...look.attrs, date: null }));
    }
  }
  if (!put) return tr;
  put.go?.({ tr });
  const { from, to, $from } = tr.selection;
  const letters = (tr.storedMarks ?? state.storedMarks ?? (from === to ? $from.marks() : ($from.nodeAfter?.marks ?? $from.marks()))).filter(({ type }) => type !== mark);
  const parts = [...(put.before ? [{ type: "text", text: put.before }] : []), ...(put.look ? dateNodes(field.key, put.look) : [{ type: "text", text: "{{" + field.key + "}}" }])];
  const nodes = parts.map((part) => {
    const node = state.schema.nodeFromJSON(part);
    return node.mark(node.marks.reduce<readonly Mark[]>((all, one) => one.addToSet(all), letters));
  });
  return tr.replaceWith(from, to, nodes).setStoredMarks(letters).scrollIntoView();
}
