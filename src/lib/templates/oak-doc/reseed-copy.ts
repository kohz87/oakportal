import { isTag, type Element, type ChildNode } from "domhandler";
import { findDescendants } from "./find-descendants";

// Gives a copied paragraph and content control fresh ids so Word does not see duplicates. `nextId` hands out control ids,
// `nextHex` Word's paragraph ids.
export function reseedCopy(node: ChildNode, nextId: () => string, nextHex: () => string): void {
  if (!isTag(node)) return;
  const all: Element[] = [node, ...findDescendants(node, "w:p"), ...findDescendants(node, "w:id")];
  for (const element of all) {
    if (element.name === "w:p" && element.attribs["w14:paraId"] !== undefined) {
      element.attribs["w14:paraId"] = nextHex();
      if (element.attribs["w14:textId"] !== undefined) element.attribs["w14:textId"] = nextHex();
    }
    if (element.name === "w:id" && element.attribs["w:val"] !== undefined) element.attribs["w:val"] = nextId();
  }
}
