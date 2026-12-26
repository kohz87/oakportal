import { newSectionId } from "@/lib/templates/sections/new-section-id";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import { splitByHeadings } from "@/lib/templates/sections/split-by-headings";
import type { TemplateRow } from "./template-rows";

// The sections a section can be cut into at its headings, in its place: each is on when it was, and the first keeps its id, so what points at it still does. Null when there is nothing to cut, or when
// cutting would print something else: a numbered one has one number, and one that repeats prints all of itself for each person.
export function splitSection({ attrs, node, links }: TemplateRow): SectionNode[] | null {
  if (attrs.numbered || attrs.repeat || links.length > 0) return null;
  const parts = splitByHeadings({ type: "doc", content: node.content }, newSectionId);
  return parts?.map((part, index) => ({ ...part, attrs: { ...attrs, title: part.attrs.title, ...(index === 0 ? {} : { id: part.attrs.id, pageBreakBefore: false }) } })) ?? null;
}
