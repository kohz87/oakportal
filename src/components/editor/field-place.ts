import type { Node as ProseNode } from "@tiptap/pm/model";
import { nodeFields } from "./node-fields";

// Where the text first shows this question, or null when it does not.
export function fieldPlace(doc: ProseNode, key: string): number | null {
  let place: number | null = null;
  doc.descendants((node, pos) => {
    if (place === null && node.isAtom && nodeFields(doc, pos).some((one) => one.key === key && !one.person)) place = pos;
    return place === null;
  });
  return place;
}
