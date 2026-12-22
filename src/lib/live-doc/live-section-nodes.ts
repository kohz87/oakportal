import { listSections } from "@/lib/templates/sections/list-sections";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import type { LiveDocument } from "./live-document";

// Every section of the document in its own order: from the text when it is on, from the state when it is off. A repeated section gives its
// pattern, followed by each person's copy.
export function liveSectionNodes({ doc, state }: LiveDocument): SectionNode[] {
  const inText = new Map(listSections(doc).map((node) => [node.attrs.id, node]));
  return state.sectionOrder.flatMap((id) => state.sections[id]?.pattern ?? state.sections[id]?.parked ?? inText.get(id) ?? []);
}
