import type { Element } from "domhandler";
import { childNamed } from "./child-named";

// The w:val of one property of a content control ("tag", "alias", "id"), or "" when it has none.
export function sdtPropertyVal(sdt: Element, property: string): string {
  return childNamed(childNamed(sdt, "w:sdtPr"), "w:" + property)?.attribs["w:val"] ?? "";
}
