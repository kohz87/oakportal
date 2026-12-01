import { isTag, type Element, type ParentNode } from "domhandler";
import { findControlsTagged } from "./find-controls-tagged";

// The paragraph a field control sits in (the first control with this tag below the root), if any.
export function paragraphHolding(root: ParentNode, tag: string): Element | undefined {
  let node: ParentNode | null = findControlsTagged(root, tag)[0] ?? null;
  while (node && !(isTag(node) && node.name === "w:p")) node = node.parent;
  return node && isTag(node) ? node : undefined;
}
