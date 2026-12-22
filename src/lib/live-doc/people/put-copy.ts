import type { LiveDocument } from "@/lib/live-doc/live-document";
import type { LiveSection } from "@/lib/live-doc/live-state-schema";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";

// Puts a person's copy after the section with the given id, in the order of the sections and, when its repeated section is on, in the text. There
// it goes after the nearest section before it that is there (one that is off is not), else before the next one, else at the end.
export function putCopy({ doc, state }: LiveDocument, copy: SectionNode, afterId: string, { on, by }: Pick<LiveSection, "on" | "by">): LiveDocument {
  const { id } = copy.attrs;
  const at = state.sectionOrder.indexOf(afterId) + 1;
  const sectionOrder = [...state.sectionOrder.slice(0, at), id, ...state.sectionOrder.slice(at)];
  const kept = (section: LiveSection) => ({ ...state, sectionOrder, sections: { ...state.sections, [id]: section } });
  if (!on && by !== "required") return { doc, state: kept({ on: false, by, parked: copy, pattern: null }) };
  const content = doc.content ?? [];
  const placeOf = (sectionId: string) => content.findIndex((node) => node.type === "oakSection" && node.attrs?.id === sectionId);
  const before = sectionOrder.slice(0, at).reverse().map(placeOf).find((place) => place >= 0);
  const next = sectionOrder.slice(at + 1).map(placeOf).find((place) => place >= 0);
  const index = before !== undefined ? before + 1 : (next ?? content.length);
  return { doc: { ...doc, content: content.toSpliced(index, 0, copy) }, state: kept({ on: true, by, parked: null, pattern: null }) };
}
