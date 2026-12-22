import { isHistoryTransaction } from "@tiptap/pm/history";
import type { EditorState, Transaction } from "@tiptap/pm/state";
import { newSignatureId } from "@/lib/templates/signatures/new-signature-id";
import { signaturesBySection } from "./signatures-by-section";

// After an edit, gives a new id to every signature block that came into a section by pasting, dragging or joining: a box for signing follows the
// id of its block, so an id is never used again for another. A section that was just switched on, and what Undo brings back, keep theirs. Null
// when nothing is wrong.
export function keepSignatureIds(transactions: readonly Transaction[], before: EditorState, after: EditorState): Transaction | null {
  if (!transactions.some((tr) => tr.docChanged) || transactions.some(isHistoryTransaction)) return null;
  const then = signaturesBySection(before.doc);
  const tr = after.tr;
  for (const [section, blocks] of signaturesBySection(after.doc)) {
    const known = then.get(section) && new Set(then.get(section)!.map((one) => one.id));
    const seen = new Set<string | null>([null]);
    for (const { pos, id } of blocks) {
      if (seen.has(id) || (known && !known.has(id))) tr.setNodeAttribute(pos, "id", newSignatureId());
      seen.add(id);
    }
  }
  return tr.docChanged ? tr : null;
}
