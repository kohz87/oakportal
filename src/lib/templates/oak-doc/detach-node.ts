import type { ChildNode } from "domhandler";

// Takes a node out of its parent.
export function detachNode(node: ChildNode): void {
  const parent = node.parent;
  if (!parent) return;
  const index = parent.children.indexOf(node);
  if (index >= 0) parent.children.splice(index, 1);
  node.parent = null;
}
