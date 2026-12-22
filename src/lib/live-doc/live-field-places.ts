import { listPieces } from "@/lib/templates/sections/list-pieces";
import type { FieldAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { REPEAT_ITEM_NAMES } from "@/lib/templates/sections/repeat-item-names";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { listFieldNodes } from "./list-field-nodes";
import type { LiveDocument } from "./live-document";

// Where a live document uses its questions. text: how many places of the text show each one. elsewhere: the keys that stand in a section that
// is off, or name the entry of a repeated section ({{director.name}}), which its list fills: those are no questions there.
export function liveFieldPlaces({ doc, state }: LiveDocument): { text: Map<string, number>; elsewhere: Set<string> } {
  const text = new Map<string, number>();
  const elsewhere = new Set<string>();
  const parked = Object.values(state.sections).flatMap((section) => section.parked ?? []);
  const read = (root: TiptapNode, shown: boolean) => {
    for (const { section, blocks } of listPieces(root)) {
      const listed = section?.attrs.repeat ? REPEAT_ITEM_NAMES[section.attrs.repeat] : [];
      for (const node of blocks.flatMap(listFieldNodes)) {
        const { key, person } = node.attrs as FieldAttrs;
        if (person) continue;
        if (shown && !listed.includes(key.split(".")[0]!)) text.set(key, (text.get(key) ?? 0) + 1);
        else elsewhere.add(key);
      }
    }
  };
  read(doc, true);
  read({ type: "doc", content: parked }, false);
  return { text, elsewhere };
}
