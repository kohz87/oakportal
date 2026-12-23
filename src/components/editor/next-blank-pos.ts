import type { Node as ProseNode } from "@tiptap/pm/model";
import { NodeSelection, type EditorState } from "@tiptap/pm/state";
import { isBlankField } from "@/lib/live-doc/is-blank-field";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { nodeFields } from "./node-fields";

// Where the next field without a value stands after the cursor, starting again at the top after the last one; null when none is left. A
// signature block with one counts as its place. With around false the last one is the end, for a page that goes on to another document.
export function nextBlankPos({ doc, selection }: EditorState, around = true): number | null {
  const live = doc.attrs.live as LiveState;
  const blanks: number[] = [];
  doc.descendants((node: ProseNode, pos) => void (node.isAtom && nodeFields(doc, pos).some((attrs) => isBlankField(live, attrs)) && blanks.push(pos)));
  // A field that is itself chosen was the last stop.
  const from = selection instanceof NodeSelection ? selection.from + 1 : selection.from;
  return blanks.find((pos) => pos >= from) ?? (around ? blanks[0] : null) ?? null;
}
