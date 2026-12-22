import type { Node as ProseNode } from "@tiptap/pm/model";
import { nodeFields } from "@/components/editor/node-fields";
import { readLiveField } from "@/lib/live-doc/read-live-field";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import type { FieldAttrs } from "@/lib/templates/sections/oak-node-schemas";

// The field to change when this place of the text is clicked: the field itself, or in a signature block the first one that is blank, else its
// first. Null when there is none.
export function chosenField(doc: ProseNode, pos: number): FieldAttrs | null {
  const state = doc.attrs.live as LiveState;
  const fields = nodeFields(doc, pos);
  return fields.find((attrs) => !readLiveField(state, attrs)?.value.trim()) ?? fields[0] ?? null;
}
