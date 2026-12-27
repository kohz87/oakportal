import { TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import { insertPlace } from "./insert-place";

// The way to where the marker stands, for the step that puts a field in there: go moves the cursor in that same step, so that Undo brings it back to where it was. space: what goes in front of the field, a space when the cursor was in the middle of a word.
export function goToInsertPlace(state: EditorState): { space: "" | " "; go: (step: { tr: Transaction }) => true } {
  const { from, to, spaced } = insertPlace(state);
  const go = ({ tr }: { tr: Transaction }) => {
    if (from === to && from !== state.selection.from) tr.setSelection(TextSelection.create(tr.doc, from)).setStoredMarks(state.storedMarks ?? state.selection.$from.marks());
    return true as const;
  };
  return { space: spaced ? " " : "", go };
}
