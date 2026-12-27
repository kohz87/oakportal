import type { EditorState } from "@tiptap/pm/state";

// The selected words when they can become a field: some of one line, without a field or a piece among them. Null otherwise.
export function selectedWords(state: EditorState): string | null {
  const { $from, $to, from, to, empty } = state.selection;
  if (empty || !$from.sameParent($to) || !$from.parent.isTextblock) return null;
  let isPlain = true;
  state.doc.nodesBetween(from, to, (node) => void (node.isInline && !node.isText && (isPlain = false)));
  const words = state.doc.textBetween(from, to);
  return isPlain && words.trim() !== "" && !/[{}]/.test(words) && words.length <= 5000 ? words.trim() : null;
}
