import type { LiveDocument } from "@/lib/live-doc/live-document";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { repairOldConversion } from "./repair-old-conversion";

// A draft without the mistakes of an old conversion, the sections it keeps out of its text with it: one that is turned on, a person's copy written from the section, and the copy of somebody who comes back say
// then what the text says. The same object when there is no mistake.
export function repairOldLive(live: LiveDocument): LiveDocument {
  const doc = repairOldConversion(live.doc);
  const { sections, removedPeople } = live.state;
  let changed = doc !== live.doc;
  const apart = <T extends TiptapNode | null>(node: T): T => {
    if (!node) return node;
    const now = repairOldConversion({ type: "doc", attrs: live.doc.attrs, content: [node] }).content![0] as T;
    if (now !== node) changed = true;
    return now;
  };
  const state = {
    ...live.state,
    sections: Object.fromEntries(Object.entries(sections).map(([id, one]) => [id, { ...one, parked: apart(one.parked), pattern: apart(one.pattern) } as typeof one])),
    removedPeople: Object.fromEntries(Object.entries(removedPeople).map(([list, people]) => [list, people.map((one) => ({ ...one, parked: Object.fromEntries(Object.entries(one.parked).map(([id, node]) => [id, apart(node)])) }))])),
  };
  return changed ? { doc, state } : live;
}
