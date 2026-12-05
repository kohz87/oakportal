import ts from "typescript";

// Calls visit on node and every node below it. visit may return false to skip the children of that node.
export function walkNodes(node: ts.Node, visit: (node: ts.Node) => boolean | void): void {
  if (visit(node) === false) return;
  ts.forEachChild(node, (child) => walkNodes(child, visit));
}
