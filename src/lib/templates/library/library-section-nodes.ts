import { splitRepeated } from "@/lib/templates/sections/parts/split-repeated";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import { librarySectionNode, type LibrarySectionSource } from "./library-section-node";

// A library section as a template or a document takes it, in the pieces it is stored in: a numbered one with a heading that prints for each person is its heading, which prints once, and a part with the link
// to its wording. The part's id comes from the section's (parts/part-id-of.ts), so it is the same each time.
export function librarySectionNodes(source: LibrarySectionSource, id: string): [SectionNode, ...SectionNode[]] {
  return splitRepeated(librarySectionNode(source, id), source.heading ? 1 : 0);
}
