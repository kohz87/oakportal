import { isTag, type ChildNode, type Element } from "domhandler";

// Replaces a block control (an agreement slot) by the given nodes. A control that sits alone in a paragraph takes the paragraph with it;
// one sharing a paragraph with other text cannot be replaced by blocks and is left as it is (false).
export function replaceSlotControl(control: Element, nodes: readonly ChildNode[]): boolean {
  const parent = control.parent;
  if (!parent) return false;
  let target: ChildNode = control;
  if (isTag(parent) && parent.name === "w:p") {
    if (parent.children.some((child) => child !== control && !(isTag(child) && child.name === "w:pPr"))) return false;
    if (!parent.parent) return false;
    target = parent;
  }
  const holder = target.parent;
  if (!holder) return false;
  holder.children.splice(holder.children.indexOf(target), 1, ...nodes);
  for (const node of nodes) node.parent = holder;
  target.parent = null;
  return true;
}
