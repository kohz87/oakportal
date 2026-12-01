import { findDescendants } from "./find-descendants";
import type { ParentNode } from "domhandler";

// One more than the highest content control id in the part, so copies can be given ids that are free.
export function nextControlId(root: ParentNode): number {
  const ids = findDescendants(root, "w:id").map((element) => Number(element.attribs["w:val"])).filter((value) => Number.isInteger(value));
  return Math.max(1000, ...ids) + 1;
}
