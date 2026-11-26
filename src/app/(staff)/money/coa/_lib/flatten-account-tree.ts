import type { AccountNode } from "@/server/coa/build-account-tree";

// Depth-first list of the tree, so each account renders as one row at its indent.
export function flattenAccountTree(nodes: readonly AccountNode[]): AccountNode[] {
  return nodes.flatMap((node) => [node, ...flattenAccountTree(node.children)]);
}
