import type { FieldAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { listFieldNodes } from "./list-field-nodes";
import type { LiveDocument } from "./live-document";
import { readLiveField } from "./read-live-field";

// Every place in the text whose field has no value, in order. Sections that are off are not in the text, so they have none.
export function findBlanks({ doc, state }: LiveDocument): FieldAttrs[] {
  return listFieldNodes(doc)
    .map((node) => node.attrs as FieldAttrs)
    .filter((attrs) => !readLiveField(state, attrs)?.value.trim());
}
