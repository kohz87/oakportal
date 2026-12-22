import type { Node as ProseNode } from "@tiptap/pm/model";
import { NodeSelection, type EditorState } from "@tiptap/pm/state";
import { readLiveField } from "@/lib/live-doc/read-live-field";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { OAK_FIELD, type FieldAttrs } from "@/lib/templates/sections/oak-node-schemas";

// Where the next field without a value stands after the cursor, starting again at the top after the last one; null when none is left.
export function nextBlankPos({ doc, selection }: EditorState): number | null {
  const live = doc.attrs.live as LiveState;
  const blanks: number[] = [];
  doc.descendants((node: ProseNode, pos) => void (node.type.name === OAK_FIELD && !readLiveField(live, node.attrs as FieldAttrs)?.value.trim() && blanks.push(pos)));
  // A field that is itself chosen was the last stop.
  const from = selection instanceof NodeSelection ? selection.from + 1 : selection.from;
  return blanks.find((pos) => pos >= from) ?? blanks[0] ?? null;
}
