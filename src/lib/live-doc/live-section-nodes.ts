import { listSections } from "@/lib/templates/sections/list-sections";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import type { LiveDocument } from "./live-document";

// Every section of the document in its own order, from the text when it is on and from the state when it is off.
export function liveSectionNodes({ doc, state }: LiveDocument): SectionNode[] {
  const inText = new Map(listSections(doc).map((node) => [node.attrs.id, node]));
  return state.sectionOrder.flatMap((id) => state.sections[id]?.parked ?? inText.get(id) ?? []);
}
