import { sectionLabel } from "../sections/section-label";
import type { TiptapNode } from "../tiptap-types";
import { strayLinks } from "./stray-links";
import { withoutOffSections } from "./without-off-sections";

// Why a text can't be published while a link to a section of the library stands where its words can't print, or null. A section that is off prints nothing, so it stops nothing until somebody turns it on.
export function strayLinksProblem(doc: TiptapNode): string | null {
  const [first] = strayLinks(withoutOffSections(doc));
  if (!first) return null;
  const where = first.section === null ? "" : " in “" + sectionLabel(first.section) + "”";
  const then = first.alone ? "as it is written" + where + ". Take it out, and add the section from the library instead." : "where it stands" + where + ". Put it on a line of its own, outside lists and tables, or take it out.";
  return "The words of the section “" + (first.name || "without a name") + "” can't print " + then;
}
