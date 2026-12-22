import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { LiveDocument } from "./live-document";
import type { LiveState } from "./live-state-schema";

// The document with a change made to all of its text: every section, also those that are off, the patterns and what was taken out with a person;
// or the whole text when it has no sections. The change keeps what it is given a section or the document.
export function changeLiveText({ doc, state }: LiveDocument, change: (holder: TiptapNode) => TiptapNode): LiveDocument {
  const section = <T extends SectionNode | null>(node: T): T => (node === null ? node : (change(node) as T));
  return {
    doc: state.sectionOrder.length === 0 ? change(doc) : { ...doc, content: (doc.content ?? []).map(change) },
    state: {
      ...state,
      sections: Object.fromEntries(Object.entries(state.sections).map(([id, one]) => [id, { ...one, parked: section(one.parked), pattern: section(one.pattern) }])) as LiveState["sections"],
      removedPeople: Object.fromEntries(
        Object.entries(state.removedPeople).map(([list, people]) => [list, people.map((one) => ({ ...one, parked: Object.fromEntries(Object.entries(one.parked).map(([id, node]) => [id, section(node)])) }))]),
      ),
    },
  };
}
