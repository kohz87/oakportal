import type { Element, ParentNode } from "domhandler";
import { findDescendants } from "./find-descendants";
import { sdtPropertyVal } from "./sdt-property-val";

// The content controls below the root whose tag is one of the given tags, in document order.
export function findControlsTagged(root: ParentNode, ...tags: string[]): Element[] {
  return findDescendants(root, "w:sdt").filter((sdt) => tags.includes(sdtPropertyVal(sdt, "tag")));
}
