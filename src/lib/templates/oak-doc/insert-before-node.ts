import type { ChildNode } from "domhandler";

// Puts a node in the same parent, just before another node.
export function insertBeforeNode(reference: ChildNode, node: ChildNode): void {
  const parent = reference.parent;
  if (!parent) return;
  parent.children.splice(parent.children.indexOf(reference), 0, node);
  node.parent = parent;
}
