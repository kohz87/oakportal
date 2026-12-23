import type { Element, ParentNode } from "domhandler";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import { findDescendants } from "@/lib/templates/oak-doc/find-descendants";

// How wide the text of a Word document is between its margins, in twentieths of a point: that of its last section, or of an A4 page with Word's own margins.
export function wordTextWidth(doc: ParentNode): number {
  const section: Element | undefined = findDescendants(doc, "w:sectPr").at(-1);
  const page = childNamed(section, "w:pgSz")?.attribs["w:w"];
  const margins = childNamed(section, "w:pgMar")?.attribs;
  const width = Number(page ?? 11906) - Number(margins?.["w:left"] ?? 1440) - Number(margins?.["w:right"] ?? 1440) - Number(margins?.["w:gutter"] ?? 0);
  return Number.isFinite(width) && width > 0 ? width : 9026;
}
