import { isTag, type Element, type ParentNode } from "domhandler";

// Every element named `name` (such as "w:sdt") below the root, in document order. Walks with a stack of its own, so a deeply nested
// part cannot overflow the call stack.
export function findDescendants(root: ParentNode, name: string): Element[] {
  const found: Element[] = [];
  const stack = [...root.children].reverse();
  while (stack.length > 0) {
    const node = stack.pop()!;
    if (!isTag(node)) continue;
    if (node.name === name) found.push(node);
    for (let index = node.children.length - 1; index >= 0; index -= 1) stack.push(node.children[index]!);
  }
  return found;
}
