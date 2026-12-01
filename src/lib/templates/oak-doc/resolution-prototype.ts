import type { Element, ParentNode } from "domhandler";
import { childNamed } from "./child-named";
import { findDescendants } from "./find-descendants";

export type ResolutionPrototype = { paragraphProperties: Element | undefined; runProperties: Element | undefined };

// The formatting of the resolutions slot: the properties of its first paragraph and its first run.
export function resolutionPrototype(slot: ParentNode): ResolutionPrototype {
  return {
    paragraphProperties: childNamed(findDescendants(slot, "w:p")[0], "w:pPr"),
    runProperties: childNamed(findDescendants(slot, "w:r")[0], "w:rPr"),
  };
}
