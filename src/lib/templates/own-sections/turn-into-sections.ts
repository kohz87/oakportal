import type { ResolutionClause } from "@/lib/templates/resolutions/resolution-clause";
import type { ResolutionList } from "@/lib/templates/resolutions/resolution-list-schema";
import { listSections } from "@/lib/templates/sections/list-sections";
import { joinNumberedParts } from "@/lib/templates/sections/parts/join-numbered-parts";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { presetAsSections } from "./preset-as-sections";
import { wrapLooseText } from "./wrap-loose-text";

// A template as its page shows it: everything it prints is a section of its list, and a numbered heading is one with what stands under it. The same template gives the same ids each time, so the page, its preview and its save speak of the same
// sections. placeholders: what is known about the questions that came with the resolutions. The doc is the given one when there is nothing to turn.
export function turnIntoSections(doc: TiptapNode, list: ResolutionList | null, clauses: ReadonlyMap<string, ResolutionClause>): { doc: TiptapNode; placeholders: unknown[] } {
  const own = list ? presetAsSections(doc, list, clauses) : { doc, placeholders: [] };
  const taken = new Set(listSections(own.doc).map(({ attrs }) => attrs.id));
  let count = 0;
  const makeId = () => {
    do count += 1;
    while (taken.has("text_" + count));
    return "text_" + count;
  };
  return { ...own, doc: joinNumberedParts(wrapLooseText(own.doc, makeId)) };
}
