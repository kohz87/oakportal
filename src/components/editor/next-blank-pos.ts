import type { Node as ProseNode } from "@tiptap/pm/model";
import { NodeSelection, type EditorState } from "@tiptap/pm/state";
import { readLiveField } from "@/lib/live-doc/read-live-field";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { nodeFields } from "./node-fields";

// Where the next field without a value stands after the cursor, starting again at the top after the last one; null when none is left. A
// signature block with one counts as its place.
export function nextBlankPos({ doc, selection }: EditorState): number | null {
  const live = doc.attrs.live as LiveState;
  const blanks: number[] = [];
  doc.descendants((node: ProseNode, pos) => void (node.isAtom && nodeFields(doc, pos).some((attrs) => !readLiveField(live, attrs)?.value.trim()) && blanks.push(pos)));
  // A field that is itself chosen was the last stop.
  const from = selection instanceof NodeSelection ? selection.from + 1 : selection.from;
  return blanks.find((pos) => pos >= from) ?? blanks[0] ?? null;
}
