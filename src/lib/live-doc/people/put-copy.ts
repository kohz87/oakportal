import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import type { LiveDocument } from "./live-document";

// Puts a person's copy after the section with the given id, in the order of the sections and in the text. In the text it goes after the nearest
// section before it that is there (one that is off is not), else before the next one, else at the end.
export function putCopy({ doc, state }: LiveDocument, copy: SectionNode, afterId: string): LiveDocument {
  const { id, use } = copy.attrs;
  const at = state.sectionOrder.indexOf(afterId) + 1;
  const sectionOrder = [...state.sectionOrder.slice(0, at), id, ...state.sectionOrder.slice(at)];
  const content = doc.content ?? [];
  const placeOf = (sectionId: string) => content.findIndex((node) => node.type === "oakSection" && node.attrs?.id === sectionId);
  const before = sectionOrder.slice(0, at).reverse().map(placeOf).find((place) => place >= 0);
  const next = sectionOrder.slice(at + 1).map(placeOf).find((place) => place >= 0);
  const index = before !== undefined ? before + 1 : (next ?? content.length);
  return {
    doc: { ...doc, content: [...content.slice(0, index), copy, ...content.slice(index)] },
    state: { ...state, sectionOrder, sections: { ...state.sections, [id]: { on: true, by: use === "required" ? "required" : "default", parked: null, pattern: null } } },
  };
}
