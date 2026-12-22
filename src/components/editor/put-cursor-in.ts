import { TextSelection, type Transaction } from "@tiptap/pm/state";

// Puts the cursor at the first text inside the block that starts at a position.
export function putCursorIn(tr: Transaction, from: number): Transaction {
  return tr.setSelection(TextSelection.near(tr.doc.resolve(from + 1)));
}
